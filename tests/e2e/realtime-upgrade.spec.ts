import { test, expect } from "../fixtures";

test.describe("Real-Time Upgrade Verification Suite", () => {
  test("enforces auth isolation on private realtime and admin APIs", async ({
    request,
  }) => {
    const protectedEndpoints = [
      "/api/notifications/stream",
      "/api/notifications/push",
      "/api/admin/live",
      "/api/social/metrics",
    ];

    for (const url of protectedEndpoints) {
      const res = await request.get(url);
      expect(res.status()).toBe(401);
    }

    const adminPostEndpoints = ["/api/ai/summarize", "/api/ai/seo"];
    for (const url of adminPostEndpoints) {
      const res = await request.post(url, {
        data: { productTitle: "Test Product" },
      });
      expect(res.status()).toBe(401);
    }
  });

  test("public live deals SSE stream connects and snapshot hides internal fields", async ({
    request,
    page,
  }) => {
    await page.goto("/");

    // 1. Verify /api/deals/live SSE stream emits connected event quickly
    const sseRes = await page.evaluate(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch("/api/deals/live?mode=stream", {
          headers: { Accept: "text/event-stream" },
          signal: controller.signal,
        });
        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let text = "";
        if (reader) {
          const chunk = await reader.read();
          text = decoder.decode(chunk.value || new Uint8Array());
          await reader.cancel();
        }
        return {
          status: res.status,
          contentType: res.headers.get("content-type"),
          text,
        };
      } finally {
        clearTimeout(timer);
      }
    });

    expect(sseRes.status).toBe(200);
    expect(sseRes.contentType).toContain("text/event-stream");
    expect(sseRes.text).toContain("event: connected");

    // 2. Verify snapshot endpoint does not expose internal fields
    const searchRes = await request.get("/api/deals/search?pageSize=2");
    expect(searchRes.status()).toBe(200);
    const searchJson = (await searchRes.json()) as {
      items?: Array<{ id: string }>;
    };
    const firstId = searchJson.items?.[0]?.id;

    if (firstId) {
      const liveRes = await request.get(`/api/deals/live?ids=${firstId}`);
      expect(liveRes.status()).toBe(200);
      const liveJson = (await liveRes.json()) as {
        deals: Array<Record<string, unknown>>;
      };
      expect(liveJson.deals.length).toBeGreaterThanOrEqual(1);
      const item = liveJson.deals[0];
      expect(item).not.toHaveProperty("externalId");
      expect(item).not.toHaveProperty("sourceUrl");
      expect(item).not.toHaveProperty("reviewReason");
      expect(item).not.toHaveProperty("consecutiveFailures");
    }
  });

  test("multi-user isolation: two distinct users do not share admin access or notifications", async ({
    browser,
  }) => {
    test.setTimeout(60000);
    const suffix = Date.now();
    const userAEmail = `usera_${suffix}@example.com`;
    const userBEmail = `userb_${suffix}@example.com`;
    const password = "UserPass123!";

    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    try {
      // Register User A & User B
      const regA = await pageA.request.post("/api/auth/register", {
        data: { name: "User A", email: userAEmail, password },
      });
      expect(regA.status()).toBe(201);

      const regB = await pageB.request.post("/api/auth/register", {
        data: { name: "User B", email: userBEmail, password },
      });
      expect(regB.status()).toBe(201);

      // Sign in User A via /login
      await pageA.goto("/login");
      await pageA.fill('input[type="email"]', userAEmail);
      await pageA.fill('input[type="password"]', password);
      await pageA.click('button[type="submit"]');
      await pageA.waitForURL((url) => !url.toString().includes("/login"));

      // User A cannot access admin live telemetry or admin zone
      const adminApiRes = await pageA.request.get("/api/admin/live");
      expect(adminApiRes.status()).toBe(401);

      await pageA.goto(
        "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a",
      );
      await expect(pageA).toHaveURL(/access-denied|login/);

      // User A can access own notification stream; User B (not signed in on ctxB) cannot
      const notifResA = await pageA.request.get("/api/notifications/push");
      expect(notifResA.status()).toBe(200);

      const notifResB = await pageB.request.get("/api/notifications/push");
      expect(notifResB.status()).toBe(401);
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test("admin live dashboard renders live operations telemetry", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "admin@smartnivad.com");
    await page.fill('input[type="password"]', "Admin123!");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.toString().includes("/login"));

    await page.goto(
      "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a",
    );

    await expect(
      page.getByText(/Price Monitor & Live Operations/i),
    ).toBeVisible();
    await expect(page.getByText(/System Health/i)).toBeVisible();
    await expect(page.getByText(/Scheduler Status/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Refresh Now/i }),
    ).toBeVisible();
  });

  test("AI chat SSE endpoint streams or handles missing key gracefully without crashing", async ({
    request,
  }) => {
    const res = await request.post("/api/ai/chat", {
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      data: {
        message: "Best laptop under 50000",
        sessionId: `e2e_${Date.now()}`,
        stream: true,
      },
    });

    expect([200, 429]).toContain(res.status());
    const contentType = res.headers()["content-type"] || "";
    const body = await res.text();
    if (res.status() === 200) {
      expect(contentType).toContain("text/event-stream");
      expect(body).toMatch(/event: (deals|chunk|done|error)/);
    }

    // Also verify validation rejects empty messages cleanly
    const badRes = await request.post("/api/ai/chat", {
      data: { message: "   " },
    });
    expect(badRes.status()).toBe(400);
  });

  test("sensitive and realtime API endpoints bypass service worker cache", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      await fetch("/api/notifications", { cache: "no-store" });
      await fetch("/api/health", { cache: "no-store" });
    });

    const cachedApiUrls = await page.evaluate(async () => {
      const names = await caches.keys();
      const found: string[] = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        for (const req of keys) {
          const pathname = new URL(req.url).pathname;
          if (pathname.startsWith("/api/")) {
            found.push(req.url);
          }
        }
      }
      return found;
    });

    expect(cachedApiUrls).toEqual([]);
  });
});
