import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  isSupabaseRealtimeConfigured,
  PUBLIC_DEALS_CHANNEL,
  realtimeBus,
} from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STREAM_LIFETIME_MS = 50_000;
const HEARTBEAT_INTERVAL_MS = 20_000;

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const rate = checkRateLimit(`deals_live_${ip}`, 60, 60000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");
  const accept = req.headers.get("accept") || "";

  // SSE stream mode for real-time public deal updates without polling
  if (mode === "stream" || accept.includes("text/event-stream")) {
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      start(controller) {
        let closed = false;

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

        sendEvent("connected", {
          channel: PUBLIC_DEALS_CHANNEL,
          supabaseEnabled: isSupabaseRealtimeConfigured(),
          timestamp: new Date().toISOString(),
        });

        const onDealEvent = (evt: {
          event?: string;
          payload?: Record<string, unknown>;
        }) => {
          if (closed || !evt?.event) return;
          sendEvent(evt.event, evt.payload ?? {});
        };

        realtimeBus.on(PUBLIC_DEALS_CHANNEL, onDealEvent);

        const heartbeatTimer = setInterval(() => {
          safeEnqueue(": keepalive\n\n");
        }, HEARTBEAT_INTERVAL_MS);

        const cleanup = () => {
          if (closed) return;
          closed = true;
          clearInterval(heartbeatTimer);
          clearTimeout(maxLifeTimer);
          realtimeBus.off(PUBLIC_DEALS_CHANNEL, onDealEvent);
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

  // Lightweight JSON snapshot for specific deal IDs (strict public-field whitelist)
  const rawIds = searchParams.get("ids") || "";
  const ids = rawIds
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40);

  if (ids.length === 0) {
    return NextResponse.json({
      deals: [],
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const deals = await prisma.deal.findMany({
      where: {
        id: { in: ids },
        status: "PUBLISHED",
      },
      select: {
        id: true,
        slug: true,
        currentPrice: true,
        originalPrice: true,
        discount: true,
        inStock: true,
        dealType: true,
        isPriceStale: true,
        lastCheckedAt: true,
        expiresAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      deals,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.warn(
      "[API /deals/live] Snapshot query failed:",
      err instanceof Error ? err.message : err,
    );
    return NextResponse.json({
      deals: [],
      timestamp: new Date().toISOString(),
    });
  }
}
