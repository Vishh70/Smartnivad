"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Trash2, CheckCircle2 } from "lucide-react";

interface AlertItem {
  id: string;
  targetPrice: number;
  isActive: boolean;
  triggeredAt: string | null;
  deal: {
    id: string;
    slug: string;
    title: string;
    currentPrice: number;
    store: { name: string } | null;
  };
}

interface NotificationPref {
  emailEnabled: boolean;
  webPushEnabled: boolean;
  whatsappPhone: string;
  whatsappOptIn: boolean;
  telegramOptIn: boolean;
  minDiscount: number;
}

export function ProfileClientControls({
  initialAlerts,
  initialPref,
}: {
  initialAlerts: AlertItem[];
  initialPref: NotificationPref;
}) {
  const [alerts, setAlerts] = useState<AlertItem[]>(initialAlerts);
  const [pref, setPref] = useState<NotificationPref>(initialPref);
  const [saving, setSaving] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatusText, setPushStatusText] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const handleWebPushToggle = async (enable: boolean) => {
    setPushStatusText(null);
    setErrorMsg(null);
    setPushBusy(true);

    try {
      if (!enable) {
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          const sub = await reg?.pushManager?.getSubscription();
          await sub?.unsubscribe();
        }
        await fetch("/api/notifications/push", { method: "DELETE" });
        setPref((p) => ({ ...p, webPushEnabled: false }));
        setPushStatusText("Browser push notifications disabled.");
        return;
      }

      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setErrorMsg("Web Push is not supported in this browser.");
        return;
      }

      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();

      if (permission !== "granted") {
        setPref((p) => ({ ...p, webPushEnabled: false }));
        setErrorMsg(
          "Browser notification permission was denied. Enable it in browser site settings.",
        );
        return;
      }

      const cfgRes = await fetch("/api/notifications/push");
      const cfg = (await cfgRes.json()) as {
        configured?: boolean;
        publicKey?: string | null;
      };

      if (!cfgRes.ok || !cfg.configured || !cfg.publicKey) {
        setPref((p) => ({ ...p, webPushEnabled: true }));
        setPushStatusText(
          "Permission granted. Server VAPID keys are not configured yet; in-app live alerts remain active.",
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
        }));

      const saveRes = await fetch("/api/notifications/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      if (!saveRes.ok) {
        const errData = (await saveRes.json().catch(() => ({}))) as {
          error?: string;
        };
        setErrorMsg(errData.error || "Failed to register push subscription.");
        return;
      }

      setPref((p) => ({ ...p, webPushEnabled: true }));
      setPushStatusText("Web Push alerts enabled on this device.");
    } catch {
      setErrorMsg("Could not configure browser push notifications.");
    } finally {
      setPushBusy(false);
    }
  };

  const removeAlert = async (id: string) => {
    const prev = alerts;
    setAlerts((cur) => cur.filter((a) => a.id !== id));
    try {
      const res = await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) setAlerts(prev);
    } catch {
      setAlerts(prev);
    }
  };

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pref),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Failed to save preferences.");
      } else {
        setSavedMsg("Notification preferences saved.");
      }
    } catch {
      setErrorMsg("Network error while saving preferences.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Price Alerts */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Bell size={18} className="text-blue-700" /> Price Drop Alerts (
            {alerts.length})
          </h2>
          <Link
            href="/deal-finder"
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            Browse Deals →
          </Link>
        </div>

        {alerts.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-500 py-4">
            No price alerts set yet. Open any product page and click
            &ldquo;Notify Me&rdquo; to track price drops.
          </p>
        ) : (
          <div className="space-y-2.5">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-3 p-3 rounded-md border border-slate-200 bg-slate-50"
              >
                <div className="min-w-0">
                  <Link
                    href={`/product/${alert.deal.slug}`}
                    className="text-xs sm:text-sm font-bold text-slate-900 hover:text-blue-700 line-clamp-1"
                  >
                    {alert.deal.title}
                  </Link>
                  <div className="text-[11px] text-slate-600 mt-0.5 flex flex-wrap gap-2">
                    <span>
                      Current: ₹
                      {alert.deal.currentPrice.toLocaleString("en-IN")}
                    </span>
                    <span>·</span>
                    <span className="font-bold text-blue-700">
                      Target: ₹{alert.targetPrice.toLocaleString("en-IN")}
                    </span>
                    <span>·</span>
                    <span
                      className={
                        alert.isActive ? "text-emerald-700" : "text-slate-500"
                      }
                    >
                      {alert.isActive ? "Active" : "Triggered"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeAlert(alert.id)}
                  aria-label="Delete price alert"
                  className="p-2 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Notification Subscriptions & Consent */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
          Deal Alert Preferences
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Control how and when you receive deal notifications. You can opt out
          at any time.
        </p>

        <form
          onSubmit={savePreferences}
          className="space-y-3 text-xs sm:text-sm"
        >
          {savedMsg && (
            <div className="flex items-center gap-1.5 rounded bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 size={14} /> {savedMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <label className="flex items-center justify-between p-2.5 rounded border border-slate-200 cursor-pointer">
            <span className="font-semibold text-slate-800">
              Email Price Drop &amp; Deal Digest
            </span>
            <input
              type="checkbox"
              checked={pref.emailEnabled}
              onChange={(e) =>
                setPref((p) => ({ ...p, emailEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-blue-700"
            />
          </label>

          <div className="p-2.5 rounded border border-slate-200 space-y-1">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-800">
                Web Push Alerts {pushBusy ? "(Updating...)" : ""}
              </span>
              <input
                type="checkbox"
                disabled={pushBusy}
                checked={pref.webPushEnabled}
                onChange={(e) => void handleWebPushToggle(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
            </label>
            {pushStatusText && (
              <p className="text-[11px] text-emerald-700 font-medium">
                {pushStatusText}
              </p>
            )}
          </div>

          <label className="flex items-center justify-between p-2.5 rounded border border-slate-200 cursor-pointer">
            <span className="font-semibold text-slate-800">
              Telegram Alert Opt-in
            </span>
            <input
              type="checkbox"
              checked={pref.telegramOptIn}
              onChange={(e) =>
                setPref((p) => ({ ...p, telegramOptIn: e.target.checked }))
              }
              className="h-4 w-4 accent-blue-700"
            />
          </label>

          <div className="p-2.5 rounded border border-slate-200 space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-800">
                WhatsApp Deal Alerts (Opt-in)
              </span>
              <input
                type="checkbox"
                checked={pref.whatsappOptIn}
                onChange={(e) =>
                  setPref((p) => ({ ...p, whatsappOptIn: e.target.checked }))
                }
                className="h-4 w-4 accent-blue-700"
              />
            </label>
            <input
              type="tel"
              value={pref.whatsappPhone}
              onChange={(e) =>
                setPref((p) => ({ ...p, whatsappPhone: e.target.value }))
              }
              placeholder="+919876543210 (optional)"
              aria-label="WhatsApp phone number"
              className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="min-discount-pref"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Minimum Discount Threshold: {pref.minDiscount}%
            </label>
            <input
              id="min-discount-pref"
              type="range"
              min={0}
              max={90}
              step={5}
              value={pref.minDiscount}
              onChange={(e) =>
                setPref((p) => ({ ...p, minDiscount: Number(e.target.value) }))
              }
              className="w-full accent-blue-700"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white font-bold text-xs sm:text-sm transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Notification Preferences"}
          </button>
        </form>
      </section>
    </div>
  );
}
