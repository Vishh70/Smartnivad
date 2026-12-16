import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  getUserRealtimeChannel,
  isSupabaseRealtimeConfigured,
  realtimeBus,
} from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STREAM_LIFETIME_MS = 50_000;
const DB_FALLBACK_INTERVAL_MS = 12_000;
const HEARTBEAT_INTERVAL_MS = 20_000;

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let lastSeenAt = new Date(0);

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const sendEvent = (event: string, data: unknown) => {
        safeEnqueue(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const fetchAndPush = async (isInitial: boolean) => {
        if (closed) return;
        try {
          const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
              where: isInitial
                ? { userId }
                : { userId, createdAt: { gt: lastSeenAt } },
              orderBy: { createdAt: "desc" },
              take: 25,
            }),
            prisma.notification.count({
              where: { userId, read: false },
            }),
          ]);

          if (notifications.length > 0) {
            const newest = notifications[0].createdAt;
            if (newest > lastSeenAt) lastSeenAt = newest;
          } else if (isInitial) {
            lastSeenAt = new Date();
          }

          if (isInitial) {
            sendEvent("snapshot", {
              notifications,
              unreadCount,
              channel: getUserRealtimeChannel(userId),
              supabaseEnabled: isSupabaseRealtimeConfigured(),
            });
          } else if (notifications.length > 0) {
            sendEvent("notifications", {
              notifications,
              unreadCount,
            });
          }
        } catch (err) {
          console.warn(
            "[API /notifications/stream] Query failed:",
            err instanceof Error ? err.message : err,
          );
        }
      };

      // Initial snapshot
      await fetchAndPush(true);

      const busKey = `user:${userId}`;
      const onBusEvent = (evt: { event?: string }) => {
        if (closed) return;
        if (evt?.event === "notifications_read") {
          sendEvent("refresh", { reason: "read" });
        } else {
          void fetchAndPush(false);
        }
      };
      realtimeBus.on(busKey, onBusEvent);

      const dbTimer = setInterval(() => {
        void fetchAndPush(false);
      }, DB_FALLBACK_INTERVAL_MS);

      const heartbeatTimer = setInterval(() => {
        safeEnqueue(": keepalive\n\n");
      }, HEARTBEAT_INTERVAL_MS);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(dbTimer);
        clearInterval(heartbeatTimer);
        clearTimeout(maxLifeTimer);
        realtimeBus.off(busKey, onBusEvent);
        try {
          controller.close();
        } catch {
          // Stream already closed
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
