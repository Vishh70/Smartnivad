import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetCurrentUser = vi.fn();
const mockGetAdminLiveSnapshot = vi.fn();

vi.mock("@/lib/auth", () => ({
  getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
}));

vi.mock("@/lib/admin-telemetry", () => ({
  getAdminLiveSnapshot: (...args: unknown[]) =>
    mockGetAdminLiveSnapshot(...args),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    admin: {
      findUnique: vi.fn(),
    },
  },
}));

describe("Phase 7: Admin Live Dashboard Authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SUPER_ADMIN_EMAIL = "admin@smartnivad.com";
  });

  it("rejects unauthenticated and non-admin requests with 401", async () => {
    const { GET } = await import("@/app/api/admin/live/route");

    mockGetCurrentUser.mockResolvedValue(undefined);
    const res1 = await GET(
      new NextRequest("http://localhost:3000/api/admin/live"),
    );
    expect(res1.status).toBe(401);

    mockGetCurrentUser.mockResolvedValue({
      id: "u_user",
      email: "user@example.com",
      role: "user",
    });
    const res2 = await GET(
      new NextRequest("http://localhost:3000/api/admin/live"),
    );
    expect(res2.status).toBe(401);
  });

  it("returns live snapshot for authenticated admin", async () => {
    const { GET } = await import("@/app/api/admin/live/route");

    mockGetCurrentUser.mockResolvedValue({
      id: "1",
      email: "admin@smartnivad.com",
      role: "admin",
    });
    mockGetAdminLiveSnapshot.mockResolvedValue({
      systemHealth: {
        databaseConnected: true,
        supabaseRealtimeConfigured: false,
        webPushConfigured: false,
        geminiConfigured: false,
        timestamp: "2026-12-16T12:00:00Z",
      },
      priceMonitor: {
        lastCheckedAt: null,
        checked24h: 12,
        updated24h: 3,
        failed24h: 1,
        successRate: 92,
        staleDealsCount: 2,
        reviewQueueCount: 1,
        circuitBrokenCount: 0,
        mutexLocked: false,
      },
      notifications: {
        sent24h: 5,
        unreadTotal: 2,
        activePriceAlerts: 4,
        webPushSubscribers: 1,
      },
      socialQueue: { pending: 0, failed: 0, permanentFailed: 0 },
      providerUsage: [],
      recentLogs: [],
    });

    const res = await GET(
      new NextRequest("http://localhost:3000/api/admin/live"),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      snapshot: { priceMonitor: { checked24h: number } };
    };
    expect(data.snapshot.priceMonitor.checked24h).toBe(12);
  });
});
