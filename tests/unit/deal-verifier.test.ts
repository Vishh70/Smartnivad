import { describe, it, expect } from "vitest";
import {
  canonicalizeAffiliateUrl,
  evaluateDealQualityAndRisk,
} from "@/lib/affiliate/deal-verifier";

describe("Phase 6: Intelligent Deal Verification & Scoring", () => {
  const now = new Date("2026-12-16T12:00:00Z").getTime();

  it("scores verified historical-low deals as EXCELLENT without queuing", () => {
    const res = evaluateDealQualityAndRisk(
      {
        currentPrice: 19999,
        originalPrice: 29999,
        discount: 33,
        inStock: true,
        dealType: "HOT",
        isPriceStale: false,
        lastCheckedAt: new Date(now - 3600_000),
        lastSuccessfulCheckAt: new Date(now - 3600_000),
        rating: 4.5,
        reviewCount: 250,
        priceHistory: [{ price: 24999 }, { price: 22999 }, { price: 19999 }],
      },
      now,
    );

    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.grade).toBe("EXCELLENT");
    expect(res.shouldQueueForReview).toBe(false);
    expect(res.anomalies).toEqual([]);
  });

  it("flags inflated/misleading MRP and routes deal to review queue", () => {
    const res = evaluateDealQualityAndRisk(
      {
        currentPrice: 15000,
        originalPrice: 40000, // 63% off, but median history is 18000 (>40% inflated MRP)
        discount: 63,
        inStock: true,
        priceHistory: [{ price: 18000 }, { price: 17500 }, { price: 18500 }],
      },
      now,
    );

    expect(res.anomalies).toContain("MISLEADING_DISCOUNT");
    expect(res.shouldQueueForReview).toBe(true);
    expect(res.reviewReason).toContain("MRP");
  });

  it("flags >75% sudden price-drop glitches for manual review", () => {
    const res = evaluateDealQualityAndRisk(
      {
        currentPrice: 199,
        originalPrice: 2000,
        inStock: true,
        priceHistory: [{ price: 1800 }, { price: 1750 }],
      },
      now,
    );

    expect(res.anomalies).toContain("EXTREME_PRICE_DROP");
    expect(res.shouldQueueForReview).toBe(true);
  });

  it("penalizes stale prices clearly", () => {
    const res = evaluateDealQualityAndRisk(
      {
        currentPrice: 9999,
        originalPrice: 12999,
        inStock: true,
        isPriceStale: true,
      },
      now,
    );

    expect(res.anomalies).toContain("STALE_PRICE");
    expect(res.score).toBeLessThan(60);
  });

  it("canonicalizes affiliate URLs by stripping tracking query params", () => {
    const u1 = canonicalizeAffiliateUrl(
      "https://www.amazon.in/dp/B09G9D8KRQ/?tag=smartnivad-21&ref=sr_1_1",
    );
    const u2 = canonicalizeAffiliateUrl(
      "https://www.amazon.in/dp/B09G9D8KRQ?tag=other-21&utm_source=tg",
    );
    expect(u1).toBe(u2);
  });
});
