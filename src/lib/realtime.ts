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

export function isSupabaseRealtimeConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Emits a private event strictly to the in-process authenticated SSE bus.
 * Never broadcasts private user or admin signals onto public Supabase channels.
 */
export function emitPrivateBusEvent(
  busKey: string,
  event: string,
  payload: Record<string, unknown>,
): void {
  realtimeBus.emit(busKey, {
    event,
    payload,
    timestamp: Date.now(),
  });
}

/**
 * Publishes a strictly public catalog update (no sensitive or user-specific data)
 * to both the local SSE bus and Supabase Realtime Broadcast over HTTPS REST.
 */
export async function publishPublicDealEvent(
  event: "deal_updated" | "deals_expired",
  payload: Record<string, unknown>,
): Promise<void> {
  realtimeBus.emit(PUBLIC_DEALS_CHANNEL, {
    channel: PUBLIC_DEALS_CHANNEL,
    event,
    payload,
    timestamp: Date.now(),
  });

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
            topic: PUBLIC_DEALS_CHANNEL,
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
        `[Realtime] Supabase broadcast returned ${res.status} for ${PUBLIC_DEALS_CHANNEL}:${event}`,
      );
    }
  } catch (err) {
    console.warn(
      "[Realtime] Supabase broadcast skipped/failed (falling back to snapshot sync):",
      err instanceof Error ? err.message : err,
    );
  }
}
