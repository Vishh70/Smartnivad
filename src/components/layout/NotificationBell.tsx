"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useSession } from "next-auth/react";
import { getSupabaseRealtimeClient } from "@/lib/realtime-client";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link?: string | null;
  read: boolean;
  createdAt: string;
}

function mergeDeduplicated(
  existing: NotificationItem[],
  incoming: NotificationItem[],
): NotificationItem[] {
  const byId = new Map<string, NotificationItem>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values())
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 25);
}

export function NotificationBell() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [realtimeChannel, setRealtimeChannel] = useState<string | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  const fetchLatest = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications?: NotificationItem[];
      };
      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
    } catch {
      // Transient fetch failure ignored; stream/visibility will retry
    }
  }, []);

  // Multi-tab sync via BroadcastChannel
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
      return;
    }
    const bc = new BroadcastChannel("smartnivad_notifications");
    bcRef.current = bc;
    bc.onmessage = (event) => {
      const payload = event.data as { type?: string; id?: string } | undefined;
      if (!payload) return;
      if (payload.type === "mark_read") {
        setNotifications((prev) =>
          prev.map((n) =>
            !payload.id || n.id === payload.id ? { ...n, read: true } : n,
          ),
        );
      } else if (payload.type === "refresh") {
        void fetchLatest();
      }
    };
    return () => {
      bc.close();
      bcRef.current = null;
    };
  }, [fetchLatest]);

  // SSE stream with exponential-backoff reconnect & visibility fallback
  useEffect(() => {
    if (!session?.user) {
      setNotifications([]);
      setIsLive(false);
      setRealtimeChannel(null);
      return;
    }

    let disposed = false;
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackPollTimer: ReturnType<typeof setInterval> | null = null;
    let retryDelay = 2000;

    const closeStream = () => {
      if (es) {
        es.close();
        es = null;
      }
    };

    const connect = () => {
      if (disposed || document.hidden) return;
      closeStream();

      if (typeof EventSource === "undefined") {
        void fetchLatest();
        return;
      }

      es = new EventSource("/api/notifications/stream");

      es.addEventListener("snapshot", (event) => {
        if (disposed) return;
        retryDelay = 2000;
        setIsLive(true);
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            notifications?: NotificationItem[];
            channel?: string;
            supabaseEnabled?: boolean;
          };
          if (Array.isArray(data.notifications)) {
            setNotifications(data.notifications);
          }
          if (data.supabaseEnabled && data.channel) {
            setRealtimeChannel(data.channel);
          }
        } catch {
          // Ignore malformed event
        }
      });

      es.addEventListener("notifications", (event) => {
        if (disposed) return;
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            notifications?: NotificationItem[];
          };
          if (Array.isArray(data.notifications)) {
            setNotifications((prev) =>
              mergeDeduplicated(prev, data.notifications!),
            );
            bcRef.current?.postMessage({ type: "refresh" });
          }
        } catch {
          // Ignore malformed event
        }
      });

      es.addEventListener("refresh", () => {
        if (!disposed) void fetchLatest();
      });

      es.onerror = () => {
        setIsLive(false);
        closeStream();
        if (!disposed && !document.hidden) {
          const wait = retryDelay;
          retryDelay = Math.min(retryDelay * 2, 30000);
          reconnectTimer = setTimeout(connect, wait);
        }
      };
    };

    const handleVisibility = () => {
      if (document.hidden) {
        closeStream();
        setIsLive(false);
      } else {
        void fetchLatest();
        connect();
      }
    };

    let initialConnectTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleInitialConnect = () => {
      initialConnectTimer = setTimeout(() => {
        connect();
      }, 4000);
    };
    const onLoad = () => scheduleInitialConnect();

    if (document.readyState === "complete") {
      scheduleInitialConnect();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }
    document.addEventListener("visibilitychange", handleVisibility);

    // Light fallback refresh every 60s when SSE is disconnected
    fallbackPollTimer = setInterval(() => {
      if (!disposed && !document.hidden && !es) {
        void fetchLatest();
      }
    }, 60000);

    return () => {
      disposed = true;
      setIsLive(false);
      window.removeEventListener("load", onLoad);
      if (initialConnectTimer) clearTimeout(initialConnectTimer);
      closeStream();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (fallbackPollTimer) clearInterval(fallbackPollTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [session?.user, fetchLatest]);

  // Optional Supabase Realtime Broadcast wakeup on user's HMAC-signed channel
  useEffect(() => {
    if (!realtimeChannel || !session?.user) return;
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
        .on("broadcast", { event: "new_notification" }, () => {
          void fetchLatest();
        })
        .on("broadcast", { event: "notifications_read" }, () => {
          void fetchLatest();
        })
        .subscribe((status) => {
          if (!cancelled && status === "SUBSCRIBED") {
            setIsLive(true);
          }
        });
    });

    return () => {
      cancelled = true;
      if (activeClient && activeChannel) {
        void activeClient.removeChannel(activeChannel);
      }
    };
  }, [realtimeChannel, session?.user, fetchLatest]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (id?: string) => {
    setNotifications((prev) =>
      prev.map((n) => (!id || n.id === id ? { ...n, read: true } : n)),
    );
    bcRef.current?.postMessage({ type: "mark_read", id });
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : {}),
      });
    } catch {
      // Ignore transient errors
    }
  };

  if (!session?.user) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 hover:text-white transition-colors relative"
        aria-label="Notifications"
      >
        <Bell size={19} />
        {isLive && unreadCount === 0 && (
          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-emerald-400"
          />
        )}
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 text-slate-900">
          <div className="px-4 py-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-800">
                Notifications
              </h3>
              {isLive && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markRead()}
                className="text-xs text-blue-700 font-semibold hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                No notifications yet. Set price alerts on deals to get notified!
              </div>
            ) : (
              notifications.map((notif) => (
                <Link
                  key={notif.id}
                  href={notif.link || "/dashboard"}
                  onClick={() => {
                    if (!notif.read) void markRead(notif.id);
                    setIsOpen(false);
                  }}
                  className={`block p-3.5 border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                    notif.read ? "opacity-65" : "bg-blue-50/30"
                  }`}
                >
                  <p className="font-semibold text-xs text-slate-900">
                    {notif.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {notif.message}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1.5">
                    {new Date(notif.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
