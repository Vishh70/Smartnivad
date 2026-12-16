"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  Clock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { AdminLiveSnapshot } from "@/lib/admin-telemetry";
import { getSupabaseRealtimeClient } from "@/lib/realtime-client";

export function AdminLiveMonitor({
  initialSnapshot,
}: {
  initialSnapshot: AdminLiveSnapshot;
}) {
  const [snapshot, setSnapshot] = useState<AdminLiveSnapshot>(initialSnapshot);
  const [isLive, setIsLive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [realtimeChannel, setRealtimeChannel] = useState<string | null>(null);

  const fetchSnapshot = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/live", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        snapshot?: AdminLiveSnapshot;
        channel?: string;
        supabaseEnabled?: boolean;
      };
      if (data.snapshot) setSnapshot(data.snapshot);
      if (data.supabaseEnabled && data.channel) {
        setRealtimeChannel(data.channel);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = 3000;

    const connect = () => {
      if (disposed || document.hidden || typeof EventSource === "undefined") {
        return;
      }
      es?.close();
      es = new EventSource("/api/admin/live?mode=stream");

      es.addEventListener("snapshot", (event) => {
        if (disposed) return;
        retryDelay = 3000;
        setIsLive(true);
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            snapshot?: AdminLiveSnapshot;
            channel?: string;
            supabaseEnabled?: boolean;
          };
          if (data.snapshot) setSnapshot(data.snapshot);
          if (data.supabaseEnabled && data.channel) {
            setRealtimeChannel(data.channel);
          }
        } catch {
          // Ignore malformed event
        }
      });

      es.onerror = () => {
        setIsLive(false);
        es?.close();
        es = null;
        if (!disposed && !document.hidden) {
          const wait = retryDelay;
          retryDelay = Math.min(retryDelay * 2, 30000);
          reconnectTimer = setTimeout(connect, wait);
        }
      };
    };

    const onVisibility = () => {
      if (document.hidden) {
        setIsLive(false);
        es?.close();
        es = null;
      } else {
        void fetchSnapshot();
        connect();
      }
    };

    connect();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      setIsLive(false);
      es?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchSnapshot]);

  useEffect(() => {
    if (!realtimeChannel) return;
    let cancelled = false;
    type SupabaseClientType = NonNullable<
      Awaited<ReturnType<typeof getSupabaseRealtimeClient>>
    >;
    let activeClient: SupabaseClientType | null = null;
    let activeChannel: ReturnType<SupabaseClientType["channel"]> | null = null;

    void getSupabaseRealtimeClient().then((supabase) => {
      if (cancelled || !supabase) return;
      activeClient = supabase;
      activeChannel = supabase
        .channel(realtimeChannel)
        .on("broadcast", { event: "price_monitor_completed" }, () => {
          void fetchSnapshot();
        })
        .on("broadcast", { event: "notifications_dispatched" }, () => {
          void fetchSnapshot();
        })
        .on("broadcast", { event: "clean_expired_completed" }, () => {
          void fetchSnapshot();
        })
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (activeClient && activeChannel) {
        void activeClient.removeChannel(activeChannel);
      }
    };
  }, [realtimeChannel, fetchSnapshot]);

  const {
    systemHealth,
    priceMonitor,
    notifications,
    socialQueue,
    providerUsage,
    recentLogs,
  } = snapshot;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Activity size={18} className="text-blue-600" /> Price Monitor &amp;
          Live Operations (24h)
          {isLive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Stream
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={() => void fetchSnapshot()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          Refresh Now
        </button>
      </div>

      {/* System Health & Scheduler Status Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <p className="text-gray-500 flex items-center gap-1">
            <ShieldCheck size={13} className="text-emerald-600" /> System Health
          </p>
          <p className="font-bold text-gray-900 mt-1">
            DB {systemHealth.databaseConnected ? "OK" : "Down"} · AI{" "}
            {systemHealth.geminiConfigured ? "Ready" : "Key Unset"}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Realtime:{" "}
            {systemHealth.supabaseRealtimeConfigured
              ? "Supabase"
              : "SSE Fallback"}
            {" · "}Push:{" "}
            {systemHealth.webPushConfigured ? "VAPID On" : "VAPID Off"}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <p className="text-gray-500 flex items-center gap-1">
            <Clock size={13} /> Scheduler Status
          </p>
          <p className="font-bold text-gray-900 mt-1">
            {priceMonitor.mutexLocked ? "Job Running (Locked)" : "Idle / Ready"}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Last:{" "}
            {priceMonitor.lastCheckedAt
              ? new Date(priceMonitor.lastCheckedAt).toLocaleString("en-IN")
              : "Never"}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <p className="text-gray-500 flex items-center gap-1">
            <Bell size={13} className="text-blue-600" /> Notifications &amp;
            Alerts
          </p>
          <p className="font-bold text-gray-900 mt-1">
            {notifications.sent24h} sent (24h) ·{" "}
            {notifications.activePriceAlerts} active alerts
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Unread: {notifications.unreadTotal} · Web Push:{" "}
            {notifications.webPushSubscribers}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <p className="text-gray-500 flex items-center gap-1">
            <AlertTriangle size={13} className="text-amber-600" /> Stale &amp;
            Queues
          </p>
          <p className="font-bold text-gray-900 mt-1">
            {priceMonitor.staleDealsCount} stale ·{" "}
            {priceMonitor.reviewQueueCount} review
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Social pending: {socialQueue.pending} · Failed:{" "}
            {socialQueue.failed + socialQueue.permanentFailed}
          </p>
        </div>
      </div>

      {/* Price Monitor 24h KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Checked (24h)</p>
          <p className="text-xl font-bold text-gray-900 mt-1">
            {priceMonitor.checked24h}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Prices Updated</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {priceMonitor.updated24h}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Failures / Success Rate</p>
          <p className="text-xl font-bold text-gray-900 mt-1">
            {priceMonitor.failed24h}{" "}
            <span className="text-xs font-semibold text-gray-500">
              ({priceMonitor.successRate}%)
            </span>
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Circuit-Broken Deals</p>
          <p className="text-xl font-bold text-amber-600 mt-1">
            {priceMonitor.circuitBrokenCount}
          </p>
        </div>
      </div>

      {/* Provider API Rate Limits & Status */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-500 mb-2.5">
          Affiliate Provider API Configuration &amp; Rate Limits
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {providerUsage.map((p) => (
            <div
              key={p.provider}
              className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-3 py-2"
            >
              <div>
                <p className="font-bold text-gray-900">{p.name}</p>
                <p className="text-[11px] text-gray-500">
                  Rate Limit: {p.rateLimitPerSecond} req/s
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  p.isPaused
                    ? "bg-amber-100 text-amber-800"
                    : p.isConfigured
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-700"
                }`}
              >
                {p.isPaused
                  ? "Paused"
                  : p.isConfigured
                    ? "API Ready"
                    : "Manual Mode"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Automation Logs */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-bold text-sm text-gray-900 mb-3">
          Recent Automation Logs
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">Store</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentLogs.length > 0 ? (
                recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-3">
                      {new Date(log.checkedAt).toLocaleTimeString("en-IN")}
                    </td>
                    <td className="py-2.5 px-3 font-medium max-w-[220px] truncate">
                      {log.dealTitle}
                    </td>
                    <td className="py-2.5 px-3">{log.store}</td>
                    <td className="py-2.5 px-3 font-semibold">{log.status}</td>
                    <td className="py-2.5 px-3 text-gray-500">
                      {log.duration?.toFixed(2)}s
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-500">
                    No logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
