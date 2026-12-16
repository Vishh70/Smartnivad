import dns from "node:dns";
import { lookup as dnsLookupAsync } from "node:dns/promises";
import https from "node:https";
import net from "node:net";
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

function extractMappedIpv4FromIpv6(ip: string): string | null {
  const clean = ip.toLowerCase().split("%")[0];
  if (clean.startsWith("::ffff:")) {
    const tail = clean.slice(7);
    if (net.isIPv4(tail)) return tail;
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(tail);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    }
  }
  return null;
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().split("%")[0];

  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b, c] = parts;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 192 && b === 88 && c === 99) return true;
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    return false;
  }

  if (net.isIPv6(ip)) {
    const mappedV4 = extractMappedIpv4FromIpv6(ip);
    if (mappedV4) return isPrivateOrReservedIp(mappedV4);
    if (ip === "::" || ip === "::1") return true;
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true; // ULA fc00::/7
    if (
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb")
    ) {
      return true; // Link-local fe80::/10
    }
    if (ip.startsWith("ff")) return true; // Multicast
    if (ip.startsWith("2001:db8:") || ip.startsWith("2001:0db8:")) return true;
    return false;
  }

  return true;
}

function extractCleanHost(parsed: URL): string {
  const rawHost = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  return rawHost.startsWith("[") && rawHost.endsWith("]")
    ? rawHost.slice(1, -1)
    : rawHost;
}

export function isSafePushEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port !== "" && parsed.port !== "443") return false;

    const host = extractCleanHost(parsed);
    if (!host) return false;
    if (net.isIP(host) !== 0) {
      return !isPrivateOrReservedIp(host);
    }

    if (
      !host.includes(".") ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".localdomain") ||
      host.endsWith(".arpa")
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves the push endpoint hostname via DNS and verifies every resolved
 * IP address is publicly routable (mitigates DNS rebinding & internal SSRF).
 */
export async function verifyPublicPushEndpointDns(
  rawUrl: string,
): Promise<boolean> {
  if (!isSafePushEndpoint(rawUrl)) return false;

  const host = extractCleanHost(new URL(rawUrl));
  if (net.isIP(host) !== 0) {
    return !isPrivateOrReservedIp(host);
  }

  try {
    const records = await dnsLookupAsync(host, { all: true });
    if (!records || records.length === 0) return false;
    return records.every((record) => !isPrivateOrReservedIp(record.address));
  } catch {
    return false;
  }
}

const ssrfSafePushAgent = new https.Agent({
  lookup: (hostname, options, callback) => {
    dns.lookup(hostname, options, (err, address, family) => {
      if (err) {
        callback(err, "", 4);
        return;
      }

      if (Array.isArray(address)) {
        const publicRecords = address.filter(
          (entry) => !isPrivateOrReservedIp(entry.address),
        );
        if (
          publicRecords.length !== address.length ||
          publicRecords.length === 0
        ) {
          callback(
            new Error(
              "SSRF blocked: push endpoint resolved to private/reserved IP",
            ),
            "",
            4,
          );
          return;
        }
        callback(null, address as unknown as string, family);
        return;
      }

      if (!address || isPrivateOrReservedIp(address)) {
        callback(
          new Error(
            "SSRF blocked: push endpoint resolved to private/reserved IP",
          ),
          "",
          4,
        );
        return;
      }

      callback(null, address, family);
    });
  },
});

function isValidSubscription(raw: unknown): raw is StoredPushSubscription {
  if (!raw || typeof raw !== "object") return false;
  const sub = raw as Record<string, unknown>;
  if (typeof sub.endpoint !== "string" || !isSafePushEndpoint(sub.endpoint)) {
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
        const dnsAllowed = await verifyPublicPushEndpointDns(
          pref.pushSubscription.endpoint,
        );
        if (!dnsAllowed) {
          console.warn(
            `[WebPush] Blocked or unresolvable endpoint for user ${pref.userId}`,
          );
          return;
        }

        // `web-push` uses Node `https.request` directly (no automatic 3xx redirect following),
        // and `ssrfSafePushAgent` re-validates resolved IPs at connect time to prevent DNS rebinding.
        await webpush.sendNotification(pref.pushSubscription, encodedPayload, {
          TTL: 3600,
          urgency: "normal",
          timeout: 5000,
          agent: ssrfSafePushAgent,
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
