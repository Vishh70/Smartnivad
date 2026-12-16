"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;
let clientPromise: Promise<SupabaseClient | null> | null = null;

export function isSupabaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Lazily loads @supabase/supabase-js only when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are configured, keeping initial bundle size small.
 */
export async function getSupabaseRealtimeClient(): Promise<SupabaseClient | null> {
  if (typeof window === "undefined") return null;
  if (cachedClient) return cachedClient;
  if (clientPromise) return clientPromise;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  clientPromise = import("@supabase/supabase-js")
    .then(({ createClient }) => {
      cachedClient = createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      });
      return cachedClient;
    })
    .catch((err) => {
      console.warn(
        "[RealtimeClient] Failed to initialize Supabase client:",
        err,
      );
      return null;
    });

  return clientPromise;
}
