import { describe, it, expect } from "vitest";
import {
  evaluateDealMonitorPriority,
  getProviderMinSpacingMs,
} from "@/lib/affiliate/adaptive-scheduler";
import { getDealPriceStatus } from "@/lib/affiliate/price-freshness";

describe("Phase 3: Adaptive Price Monitoring & Freshness", () => {
  const now = new Date("2026-12-16T12:00:00Z").getTime();

  it("prioritizes alerted & wishlisted deals over cold deals", () => {
    const watched = evaluateDealMonitorPriority(
      {
        id: "d1",
        dealType: "HOT",
        clicks: 20,
        views: 100,
        isFeatured: false,
        isTrending: true,
        isPriceStale: false,
        consecutiveFailures: 0,
        lastCheckedAt: new Date(now - 30 * 60 * 1000), // 30m ago
        updatedAt: new Date(now - 30 * 60 * 1000),
        expiresAt: null,
        _count: { wishlistedBy: 5, priceAlerts: 2, priceHistory: 4 },
      },
      now,
    );

    const cold = evaluateDealMonitorPriority(
      {
        id: "d2",
        dealType: "LIVE",
        clicks: 1,
        views: 10,
        isFeatured: false,
        isTrending: false,
        isPriceStale: false,
        consecutiveFailures: 0,
        lastCheckedAt: new Date(now - 90 * 60 * 1000), // 90m ago
        updatedAt: new Date(now - 90 * 60 * 1000),
        expiresAt: null,
        _count: { wishlistedBy: 0, priceAlerts: 0, priceHistory: 1 },
      },
      now,
    );

    expect(watched.eligible).toBe(true);
    expect(cold.eligible).toBe(true);
    expect(watched.score).toBeGreaterThan(cold.score);
  });

  it("enforces exponential backoff on failing deals and cooldowns on recently checked deals", () => {
    const backedOff = evaluateDealMonitorPriority(
      {
        id: "d_fail",
        dealType: "LIVE",
        clicks: 5,
        views: 20,
        isFeatured: false,
        isTrending: false,
        isPriceStale: false,
        consecutiveFailures: 2, // 60m backoff
        lastCheckedAt: new Date(now - 20 * 60 * 1000),
        updatedAt: new Date(now - 20 * 60 * 1000),
        expiresAt: null,
      },
      now,
    );
    expect(backedOff.eligible).toBe(false);
    expect(backedOff.reason).toBe("backoff_60m");

    const cooledDown = evaluateDealMonitorPriority(
      {
        id: "d_recent",
        dealType: "LIVE",
        clicks: 0,
        views: 0,
        isFeatured: false,
        isTrending: false,
        isPriceStale: false,
        consecutiveFailures: 0,
        lastCheckedAt: new Date(now - 10 * 60 * 1000),
        updatedAt: new Date(now - 10 * 60 * 1000),
        expiresAt: null,
      },
      now,
    );
    expect(cooledDown.eligible).toBe(false);
    expect(cooledDown.reason).toBe("cooldown_active");
  });

  it("enforces retailer API spacing limits", () => {
    expect(getProviderMinSpacingMs("AMAZON")).toBeGreaterThanOrEqual(1000);
    expect(getProviderMinSpacingMs("FLIPKART")).toBeGreaterThanOrEqual(500);
  });

  it("distinguishes verified, stale, unavailable, and expired prices", () => {
    expect(
      getDealPriceStatus({ dealType: "EXPIRED", inStock: true }, now).status,
    ).toBe("EXPIRED");
    expect(
      getDealPriceStatus({ dealType: "LIVE", inStock: false }, now).status,
    ).toBe("UNAVAILABLE");
    expect(
      getDealPriceStatus(
        { dealType: "LIVE", inStock: true, isPriceStale: true },
        now,
      ).status,
    ).toBe("STALE");
    expect(
      getDealPriceStatus(
        {
          dealType: "LIVE",
          inStock: true,
          isPriceStale: false,
          lastCheckedAt: new Date(now - 3600000),
          lastSuccessfulCheckAt: new Date(now - 3600000),
        },
        now,
      ).status,
    ).toBe("VERIFIED");
  });
});
