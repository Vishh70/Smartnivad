import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockFindMany = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    deal: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}));

describe("Phase 4: Live Marketplace Public Deal Sync API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries only PUBLISHED deals and selects safe public fields without internal columns", async () => {
    mockFindMany.mockResolvedValue([
      {
        id: "deal_1",
        slug: "laptop-deal",
        currentPrice: 45999,
        originalPrice: 59999,
        discount: 23,
        inStock: true,
        dealType: "HOT",
        isPriceStale: false,
        lastCheckedAt: new Date("2026-12-16T12:00:00Z"),
        expiresAt: null,
        updatedAt: new Date("2026-12-16T12:00:00Z"),
      },
    ]);

    const { GET } = await import("@/app/api/deals/live/route");
    const req = new NextRequest(
      "http://localhost:3000/api/deals/live?ids=deal_1",
    );
    const res = await GET(req);
    const data = (await res.json()) as {
      deals: Array<Record<string, unknown>>;
    };

    expect(res.status).toBe(200);
    expect(data.deals).toHaveLength(1);
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ["deal_1"] }, status: "PUBLISHED" },
      }),
    );

    const callArg = mockFindMany.mock.calls[0][0] as {
      select: Record<string, boolean>;
    };
    expect(callArg.select.externalId).toBeUndefined();
    expect(callArg.select.sourceUrl).toBeUndefined();
    expect(callArg.select.reviewReason).toBeUndefined();
    expect(callArg.select.consecutiveFailures).toBeUndefined();
  });
});
