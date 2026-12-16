import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAdminLiveSnapshot } from "@/lib/admin-telemetry";
import {
  getAdminRealtimeChannel,
  isSupabaseRealtimeConfigured,
  realtimeBus,
} from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STREAM_LIFETIME_MS = 50_000;
const REFRESH_INTERVAL_MS = 10_000;
const HEARTBEAT_INTERVAL_MS = 20_000;

async function authorizeAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return false;

  if (
    process.env.SUPER_ADMIN_EMAIL &&
    user.email === process.env.SUPER_ADMIN_EMAIL
  ) {
    return true;
  }

  if (!user.email) return false;
  const adminUser = await prisma.admin.findUnique({
    where: { email: user.email },
    select: { id: true },
  });
  return Boolean(adminUser);
}

export async function GET(req: NextRequest) {
  const isAdmin = await authorizeAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");
  const accept = req.headers.get("accept") || "";

  if (mode !== "stream" && !accept.includes("text/event-stream")) {
    try {
      const snapshot = await getAdminLiveSnapshot();
      return NextResponse.json({
        snapshot,
        channel: getAdminRealtimeChannel(),
        supabaseEnabled: isSupabaseRealtimeConfigured(),
      });
    } catch (err) {
      console.error("[API /admin/live] Error:", err);
      return NextResponse.json(
        { error: "Failed to gather live admin metrics" },
        { status: 500 },
      );
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const pushSnapshot = async () => {
        if (closed) return;
        try {
          const snapshot = await getAdminLiveSnapshot();
          safeEnqueue(
            `event: snapshot\ndata: ${JSON.stringify({
              snapshot,
              channel: getAdminRealtimeChannel(),
              supabaseEnabled: isSupabaseRealtimeConfigured(),
            })}\n\n`,
          );
        } catch (err) {
          console.warn(
            "[API /admin/live stream] Snapshot failed:",
            err instanceof Error ? err.message : err,
          );
        }
      };

      await pushSnapshot();

      const onAdminEvent = () => {
        void pushSnapshot();
      };
      realtimeBus.on("admin:ops", onAdminEvent);

      const refreshTimer = setInterval(() => {
        void pushSnapshot();
      }, REFRESH_INTERVAL_MS);

      const heartbeatTimer = setInterval(() => {
        safeEnqueue(": keepalive\n\n");
      }, HEARTBEAT_INTERVAL_MS);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(refreshTimer);
        clearInterval(heartbeatTimer);
        clearTimeout(maxLifeTimer);
        realtimeBus.off("admin:ops", onAdminEvent);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      const maxLifeTimer = setTimeout(cleanup, STREAM_LIFETIME_MS);
      req.signal.addEventListener("abort", cleanup, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
