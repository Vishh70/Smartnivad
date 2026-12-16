/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import type {
  PrecacheEntry,
  SerwistGlobalConfig,
  RuntimeCaching,
} from "serwist";
import {
  Serwist,
  CacheFirst,
  NetworkFirst,
  NetworkOnly,
  ExpirationPlugin,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const PRIVATE_OR_SENSITIVE_PREFIXES = [
  "/secure-management-zone-",
  "/dashboard",
  "/profile",
  "/wishlist",
  "/alerts",
  "/login",
  "/register",
  "/access-denied",
];

const customCache: RuntimeCaching[] = [
  {
    // Never cache API endpoints (auth, notifications, alerts, AI SSE, cron, live prices)
    matcher: ({ url }) =>
      url.origin === self.location.origin && url.pathname.startsWith("/api"),
    handler: new NetworkOnly(),
  },
  {
    // Never cache authenticated, admin, or user-specific pages
    matcher: ({ url }) =>
      url.origin === self.location.origin &&
      PRIVATE_OR_SENSITIVE_PREFIXES.some((prefix) =>
        url.pathname.startsWith(prefix),
      ),
    handler: new NetworkOnly(),
  },
  {
    matcher: ({ request }) =>
      request.destination === "image" ||
      request.destination === "font" ||
      request.destination === "script" ||
      request.destination === "style",
    handler: new CacheFirst({
      cacheName: "smartnivad-static-assets",
      plugins: [
        new ExpirationPlugin({
          maxEntries: 200,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 Days
        }),
      ],
    }),
  },
  {
    matcher: ({ request, url }) =>
      request.destination === "document" &&
      (url.pathname.startsWith("/blog") ||
        url.pathname.startsWith("/deals") ||
        url.pathname.startsWith("/store") ||
        url.pathname.startsWith("/category") ||
        url.pathname.startsWith("/brand")),
    handler: new NetworkFirst({
      cacheName: "smartnivad-pages-cache",
      plugins: [
        new ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        }),
      ],
    }),
  },
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: false,
  navigationPreload: false,
  runtimeCaching: customCache,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();

// Web Push Notification handler (Phase 2)
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data: {
    title?: string;
    body?: string;
    url?: string;
    tag?: string;
  } = {};

  try {
    data = event.data.json() as typeof data;
  } catch {
    data = { title: "SmartNivad Alert", body: event.data.text() };
  }

  const title = data.title || "SmartNivad Deal Alert";
  const body = data.body || "A tracked deal has a new update.";
  const targetUrl = data.url || "/profile";
  const tag = data.tag || "smartnivad-deal-alert";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      icon: "/apple-icon.png",
      badge: "/favicon.ico",
      data: { url: targetUrl },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data as { url?: string } | undefined)?.url;
  const targetUrl =
    typeof rawUrl === "string" && rawUrl.startsWith("/") ? rawUrl : "/profile";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (
            "focus" in client &&
            client.url.startsWith(self.location.origin)
          ) {
            if ("navigate" in client) {
              void client.navigate(targetUrl);
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
