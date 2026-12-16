import fs from "fs";
import path from "path";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetCurrentUser = vi.fn();

vi.mock("@/lib/auth", () => ({
  getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notificationPreference: {
      upsert: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}));

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("Phase 9: Security Hardening & Authorization Regression", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "cron-test-secret-123";
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "vapid-pub";
    process.env.VAPID_PRIVATE_KEY = "vapid-priv";
  });

  it("never references server secrets or private realtime emitters in client files", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const allFiles = walkFiles(srcRoot);
    const forbiddenClientTokens = [
      "SUPABASE_SERVICE_ROLE_KEY",
      "VAPID_PRIVATE_KEY",
      "CRON_SECRET",
      "NEXTAUTH_SECRET",
      "SUPER_ADMIN_PASSWORD_HASH",
      "GEMINI_API_KEY",
      '@/lib/realtime"',
      "user_notif_",
      "admin_ops_",
    ];

    for (const file of allFiles) {
      const content = fs.readFileSync(file, "utf8");
      const isClient =
        content.includes('"use client"') || content.includes("'use client'");
      if (!isClient) continue;

      for (const token of forbiddenClientTokens) {
        expect(
          content.includes(token),
          `${path.relative(srcRoot, file)} must not contain ${token}`,
        ).toBe(false);
      }
    }
  });

  it("rejects non-HTTPS Web Push subscription URLs and unauthenticated push mutations", async () => {
    const { POST, DELETE } = await import("@/app/api/notifications/push/route");

    mockGetCurrentUser.mockResolvedValue(undefined);
    const unauthPost = await POST(
      new NextRequest("http://localhost:3000/api/notifications/push", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
    expect(unauthPost.status).toBe(401);

    const unauthDel = await DELETE();
    expect(unauthDel.status).toBe(401);

    mockGetCurrentUser.mockResolvedValue({ id: "u1", role: "user" });
    const httpSub = await POST(
      new NextRequest("http://localhost:3000/api/notifications/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: "http://insecure.example.com/push",
          keys: { p256dh: "1234567890abcdef", auth: "12345678" },
        }),
      }),
    );
    expect(httpSub.status).toBe(400);
  });

  it("rejects cron requests without valid Bearer CRON_SECRET", async () => {
    const { GET } = await import("@/app/api/cron/update-prices/route");

    const noAuth = await GET(
      new Request("http://localhost:3000/api/cron/update-prices"),
    );
    expect(noAuth.status).toBe(401);

    const badAuth = await GET(
      new Request("http://localhost:3000/api/cron/update-prices", {
        headers: { Authorization: "Bearer wrong-token" },
      }),
    );
    expect(badAuth.status).toBe(401);
  });

  it("enforces rate limiting via checkRateLimit fallback", async () => {
    const { checkSharedRateLimit } = await import("@/lib/rate-limit");
    const prevDb = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      const id = `sec_rl_${Date.now()}`;
      expect((await checkSharedRateLimit(id, 2, 60000)).allowed).toBe(true);
      expect((await checkSharedRateLimit(id, 2, 60000)).allowed).toBe(true);
      const blocked = await checkSharedRateLimit(id, 2, 60000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfter).toBeGreaterThan(0);
    } finally {
      if (prevDb) process.env.DATABASE_URL = prevDb;
    }
  });
});
