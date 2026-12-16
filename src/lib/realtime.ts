import crypto from "crypto";
import { EventEmitter } from "events";

const globalForRealtime = globalThis as unknown as {
  realtimeBus: EventEmitter | undefined;
};

export const realtimeBus: EventEmitter = (() => {
  if (!globalForRealtime.realtimeBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalForRealtime.realtimeBus = emitter;
  }
  return globalForRealtime.realtimeBus;
})();

export const PUBLIC_DEALS_CHANNEL = "public_deals";

function getSigningSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.CRON_SECRET ||
    "smartnivad-local-realtime-secret"
  );
}

/**
 * Generates an opaque, unguessable HMAC-SHA256 channel name scoped to a user ID.
 * Compatible with NextAuth sessions without exposing raw user IDs on public Broadcast.
 */
export function getUserRealtimeChannel(userId: string): string {
  const digest = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`user:${userId}`)
    .digest("hex")
    .slice(0, 24);
  return `user_notif_${digest}`;
}

export function getAdminRealtimeChannel(): string {
  const digest = crypto
    .createHmac("sha256", getSigningSecret())
    .update("admin:ops")
    .digest("hex")
    .slice(0, 24);
  return `admin_ops_${digest}`;
}

export function isSupabaseRealtimeConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Publishes an event both to the local in-process SSE bus and (when configured)
 * to Supabase Realtime Broadcast over HTTPS REST without opening a WebSocket.
 */
export async function publishRealtimeEvent(
  channel: string,
  event: string,
  payload: Record<string, unknown>,
  localBusKey?: string,
): Promise<void> {
  // 1. Emit to local SSE listeners immediately
  realtimeBus.emit(localBusKey || channel, {
    channel,
    event,
    payload,
    timestamp: Date.now(),
  });

  // 2. Broadcast via Supabase Realtime REST API if configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apiKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !apiKey) {
    return;
  }

  try {
    const baseUrl = supabaseUrl.replace(/\/+$/, "");
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`${baseUrl}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        messages: [
          {
            topic: channel,
            event,
            payload,
          },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(
        `[Realtime] Supabase broadcast returned ${res.status} for ${channel}:${event}`,
      );
    }
  } catch (err) {
    console.warn(
      "[Realtime] Supabase broadcast skipped/failed (falling back to SSE):",
      err instanceof Error ? err.message : err,
    );
  }
}
