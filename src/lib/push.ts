import * as webpush from "web-push";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

interface StoredPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

let vapidInitialized = false;

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
}

function ensureVapid(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;

  if (!vapidInitialized) {
    const contact =
      process.env.VAPID_SUBJECT ||
      `mailto:${process.env.SUPER_ADMIN_EMAIL || "alerts@smartnivad.com"}`;
    webpush.setVapidDetails(contact, pub, priv);
    vapidInitialized = true;
  }
  return true;
}

function isValidSubscription(raw: unknown): raw is StoredPushSubscription {
  if (!raw || typeof raw !== "object") return false;
  const sub = raw as Record<string, unknown>;
  if (
    typeof sub.endpoint !== "string" ||
    !sub.endpoint.startsWith("https://")
  ) {
    return false;
  }
  const keys = sub.keys as Record<string, unknown> | undefined;
  return Boolean(
    keys &&
    typeof keys.p256dh === "string" &&
    keys.p256dh.length > 0 &&
    typeof keys.auth === "string" &&
    keys.auth.length > 0,
  );
}

/**
 * Sends Web Push notifications to eligible users who opted in,
 * and cleans up expired (404/410) push subscriptions automatically.
 */
export async function sendWebPushToUsers(
  userIds: string[],
  payload: WebPushPayload,
): Promise<{ sent: number; cleaned: number; skipped: boolean }> {
  if (!ensureVapid() || userIds.length === 0) {
    return { sent: 0, cleaned: 0, skipped: true };
  }

  const uniqueUserIds = Array.from(new Set(userIds));
  const prefs = await prisma.notificationPreference.findMany({
    where: {
      userId: { in: uniqueUserIds },
      webPushEnabled: true,
    },
    select: {
      id: true,
      userId: true,
      pushSubscription: true,
    },
  });

  if (prefs.length === 0) {
    return { sent: 0, cleaned: 0, skipped: false };
  }

  let sent = 0;
  const expiredPrefIds: string[] = [];
  const encodedPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/profile",
    tag: payload.tag || "smartnivad-deal-alert",
  });

  await Promise.all(
    prefs.map(async (pref) => {
      if (!isValidSubscription(pref.pushSubscription)) {
        expiredPrefIds.push(pref.id);
        return;
      }

      try {
        await webpush.sendNotification(pref.pushSubscription, encodedPayload, {
          TTL: 3600,
          urgency: "normal",
        });
        sent++;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredPrefIds.push(pref.id);
        } else {
          console.warn(
            `[WebPush] Failed for user ${pref.userId}:`,
            err instanceof Error ? err.message : err,
          );
        }
      }
    }),
  );

  if (expiredPrefIds.length > 0) {
    await prisma.notificationPreference.updateMany({
      where: { id: { in: expiredPrefIds } },
      data: {
        webPushEnabled: false,
        pushSubscription: Prisma.JsonNull,
      },
    });
  }

  return { sent, cleaned: expiredPrefIds.length, skipped: false };
}
