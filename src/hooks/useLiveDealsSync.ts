"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DealCardProduct } from "@/components/sections/ProductCard";
import {
  getSupabaseRealtimeClient,
  isSupabaseClientConfigured,
} from "@/lib/realtime-client";

export interface PublicDealPatch {
  id: string;
  slug?: string;
  currentPrice?: number;
  originalPrice?: number;
  discount?: number;
  inStock?: boolean;
  dealType?: string;
  isPriceStale?: boolean;
  lastCheckedAt?: string | null;
  expiresAt?: string | null;
  updatedAt?: string;
}

/**
 * Subscribes to live public deal patches using at most one active channel per
 * visible tab (Supabase Broadcast when configured, SSE /api/deals/live fallback).
 * Preserves SSR order, sorting, pagination, and filters by patching matching IDs.
 */
export function useLiveDealsSync<T extends DealCardProduct>(
  deals: T[],
): {
  syncedDeals: T[];
  isLiveConnected: boolean;
  lastUpdatedAt: string | null;
} {
  const [patches, setPatches] = useState<Record<string, PublicDealPatch>>({});
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const dealIdsKey = useMemo(
    () =>
      deals
        .slice(0, 40)
        .map((d) => d.id)
        .join(","),
    [deals],
  );
  const dealIdsRef = useRef(dealIdsKey);
  dealIdsRef.current = dealIdsKey;

  useEffect(() => {
    if (!dealIdsKey) return;

    let disposed = false;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;
    let snapshotInFlight = false;

    const applyPatch = (patch: PublicDealPatch) => {
      if (!patch?.id || disposed) return;
      setPatches((prev) => ({
        ...prev,
        [patch.id]: { ...prev[patch.id], ...patch },
      }));
      setLastUpdatedAt(patch.updatedAt || new Date().toISOString());
    };

    const refreshSnapshot = async () => {
      if (
        disposed ||
        document.hidden ||
        !dealIdsRef.current ||
        snapshotInFlight
      ) {
        return;
      }
      snapshotInFlight = true;
      try {
        const res = await fetch(
          `/api/deals/live?ids=${encodeURIComponent(dealIdsRef.current)}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as { deals?: PublicDealPatch[] };
        if (Array.isArray(data.deals)) {
          for (const item of data.deals) {
            applyPatch(item);
          }
        }
      } catch {
        // Ignore transient network errors
      } finally {
        snapshotInFlight = false;
      }
    };

    type SupabaseClientType = NonNullable<
      Awaited<ReturnType<typeof getSupabaseRealtimeClient>>
    >;
    let supabaseClient: SupabaseClientType | null = null;
    let supabaseChannel: ReturnType<SupabaseClientType["channel"]> | null =
      null;

    const connectTransport = async () => {
      if (disposed || document.hidden) return;

      // 1. Prefer Supabase Realtime Broadcast when configured (zero extra DB/serverless load)
      if (isSupabaseClientConfigured()) {
        const supabase = await getSupabaseRealtimeClient();
        if (disposed || document.hidden) return;
        if (supabase) {
          supabaseClient = supabase;
          if (supabaseChannel) {
            void supabase.removeChannel(supabaseChannel);
          }
          supabaseChannel = supabase
            .channel("public_deals")
            .on("broadcast", { event: "deal_updated" }, (msg) => {
              applyPatch(msg.payload as PublicDealPatch);
            })
            .on("broadcast", { event: "deals_expired" }, () => {
              void refreshSnapshot();
            })
            .subscribe((status) => {
              if (!disposed) {
                setIsLiveConnected(status === "SUBSCRIBED");
              }
            });
          return;
        }
      }

      // 2. Serverless-friendly visibility-aware snapshot fallback (avoids holding
      // long-lived SSE lambdas open for every anonymous visitor when Supabase is unset)
      if (!fallbackTimer) {
        setIsLiveConnected(true);
        fallbackTimer = setInterval(() => {
          void refreshSnapshot();
        }, 45_000);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        setIsLiveConnected(false);
        if (fallbackTimer) {
          clearInterval(fallbackTimer);
          fallbackTimer = null;
        }
        if (supabaseClient && supabaseChannel) {
          void supabaseClient.removeChannel(supabaseChannel);
          supabaseChannel = null;
        }
      } else {
        void refreshSnapshot();
        void connectTransport();
      }
    };

    // Defer initial connection until after page load + networkidle settle
    let initialConnectTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleInitialConnect = () => {
      initialConnectTimer = setTimeout(() => {
        void connectTransport();
      }, 1500);
    };
    const onLoad = () => scheduleInitialConnect();

    if (document.readyState === "complete") {
      scheduleInitialConnect();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      setIsLiveConnected(false);
      window.removeEventListener("load", onLoad);
      if (initialConnectTimer) clearTimeout(initialConnectTimer);
      if (fallbackTimer) clearInterval(fallbackTimer);
      if (supabaseClient && supabaseChannel) {
        void supabaseClient.removeChannel(supabaseChannel);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [dealIdsKey]);

  const syncedDeals = useMemo(() => {
    if (Object.keys(patches).length === 0) return deals;
    return deals.map((deal) => {
      const patch = patches[deal.id];
      if (!patch) return deal;
      return {
        ...deal,
        ...(patch.currentPrice !== undefined
          ? { currentPrice: patch.currentPrice }
          : {}),
        ...(patch.originalPrice !== undefined
          ? { originalPrice: patch.originalPrice }
          : {}),
        ...(patch.discount !== undefined ? { discount: patch.discount } : {}),
        ...(patch.inStock !== undefined ? { inStock: patch.inStock } : {}),
        ...(patch.dealType !== undefined ? { dealType: patch.dealType } : {}),
        ...(patch.isPriceStale !== undefined
          ? { isPriceStale: patch.isPriceStale }
          : {}),
        ...(patch.lastCheckedAt !== undefined
          ? { lastCheckedAt: patch.lastCheckedAt }
          : {}),
        ...(patch.expiresAt !== undefined
          ? { expiresAt: patch.expiresAt }
          : {}),
      };
    });
  }, [deals, patches]);

  return { syncedDeals, isLiveConnected, lastUpdatedAt };
}
