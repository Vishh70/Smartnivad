import { getDealPriceStatus } from "./price-freshness";

export interface PriceHistorySample {
  price: number;
  originalPrice?: number | null;
  capturedAt?: Date | string;
}

export type DealQualityGrade = "EXCELLENT" | "GOOD" | "FAIR" | "CAUTION";

export interface DealQualitySignal {
  code: string;
  impact: number;
  label: string;
}

export interface DealQualityAssessment {
  score: number;
  grade: DealQualityGrade;
  shouldQueueForReview: boolean;
  reviewReason: string | null;
  anomalies: string[];
  signals: DealQualitySignal[];
}

export interface DealVerificationInput {
  currentPrice: number;
  originalPrice: number;
  discount?: number;
  inStock?: boolean;
  dealType?: string | null;
  isPriceStale?: boolean;
  consecutiveFailures?: number;
  lastCheckedAt?: Date | string | null;
  lastSuccessfulCheckAt?: Date | string | null;
  rating?: number;
  reviewCount?: number;
  priceHistory?: PriceHistorySample[];
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Computes an explainable deal-quality score (0-100) and detects suspicious
 * discounts, inflated MRPs, extreme price-drop glitches, and stale prices
 * strictly from verified price history (never fabricating prices).
 */
export function evaluateDealQualityAndRisk(
  input: DealVerificationInput,
  nowMs: number = Date.now(),
): DealQualityAssessment {
  const signals: DealQualitySignal[] = [];
  const anomalies: string[] = [];

  const historyPrices = (input.priceHistory || [])
    .map((p) => p.price)
    .filter((p) => typeof p === "number" && Number.isFinite(p) && p > 0);

  let score = historyPrices.length > 0 ? 60 : 55;
  const freshness = getDealPriceStatus(input, nowMs);

  // 1. Freshness & Availability
  if (freshness.status === "VERIFIED") {
    score += 10;
    signals.push({
      code: "VERIFIED_PRICE",
      impact: 10,
      label: "Price recently verified from provider",
    });
  } else if (freshness.status === "STALE") {
    score -= 25;
    anomalies.push("STALE_PRICE");
    signals.push({
      code: "STALE_PRICE",
      impact: -25,
      label: "Price has not been verified recently",
    });
  } else if (freshness.status === "UNAVAILABLE") {
    score -= 20;
    anomalies.push("OUT_OF_STOCK");
    signals.push({
      code: "OUT_OF_STOCK",
      impact: -20,
      label: "Currently out of stock",
    });
  } else if (freshness.status === "EXPIRED") {
    score -= 30;
    anomalies.push("EXPIRED");
    signals.push({
      code: "EXPIRED",
      impact: -30,
      label: "Deal has expired",
    });
  }

  // 2. Historical Price Benchmarking (from verified PriceHistory only)
  if (historyPrices.length >= 1) {
    const minHist = Math.min(...historyPrices);
    const avgHist =
      historyPrices.reduce((acc, p) => acc + p, 0) / historyPrices.length;
    const medHist = median(historyPrices);
    const latestHist = historyPrices[historyPrices.length - 1];

    if (input.currentPrice <= minHist * 1.01) {
      score += 20;
      signals.push({
        code: "HISTORICAL_LOW",
        impact: 20,
        label: "At or near lowest verified historical price",
      });
    } else if (input.currentPrice <= avgHist * 0.92) {
      score += 12;
      signals.push({
        code: "BELOW_AVERAGE",
        impact: 12,
        label: "At least 8% below historical average",
      });
    } else if (input.currentPrice > avgHist * 1.1) {
      score -= 10;
      signals.push({
        code: "ABOVE_AVERAGE",
        impact: -10,
        label: "Currently above historical average price",
      });
    }

    // Extreme single-step drop (>75% drop vs previous verified check)
    if (latestHist > 0 && input.currentPrice < latestHist * 0.25) {
      score -= 30;
      anomalies.push("EXTREME_PRICE_DROP");
      signals.push({
        code: "EXTREME_PRICE_DROP",
        impact: -30,
        label: "Price dropped >75% vs last verified check; flagged for review",
      });
    }

    // Inflated / Misleading MRP detection against verified median historical price
    const discountPct =
      input.discount ??
      (input.originalPrice > input.currentPrice
        ? Math.round(
            ((input.originalPrice - input.currentPrice) / input.originalPrice) *
              100,
          )
        : 0);

    if (
      historyPrices.length >= 2 &&
      medHist > 0 &&
      input.originalPrice > medHist * 1.4 &&
      discountPct >= 40
    ) {
      score -= 30;
      anomalies.push("MISLEADING_DISCOUNT");
      signals.push({
        code: "MISLEADING_DISCOUNT",
        impact: -30,
        label: "Claimed MRP exceeds verified historical median by >40%",
      });
    }
  }

  // 3. Steep Discount Sanity Check
  const effectiveDiscount =
    input.discount ??
    (input.originalPrice > input.currentPrice
      ? Math.round(
          ((input.originalPrice - input.currentPrice) / input.originalPrice) *
            100,
        )
      : 0);

  if (effectiveDiscount > 85) {
    score -= 15;
    anomalies.push("SUSPICIOUS_DISCOUNT");
    signals.push({
      code: "SUSPICIOUS_DISCOUNT",
      impact: -15,
      label: `Unusually steep discount (${effectiveDiscount}% OFF)`,
    });
  }

  // 4. Customer Rating Signal
  if ((input.rating ?? 0) >= 4.0 && (input.reviewCount ?? 0) >= 20) {
    score += 8;
    signals.push({
      code: "STRONG_RATING",
      impact: 8,
      label: `Strong rating (${input.rating?.toFixed(1)}★)`,
    });
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const grade: DealQualityGrade =
    clampedScore >= 80
      ? "EXCELLENT"
      : clampedScore >= 60
        ? "GOOD"
        : clampedScore >= 40
          ? "FAIR"
          : "CAUTION";

  const reviewAnomalies = anomalies.filter((a) =>
    [
      "EXTREME_PRICE_DROP",
      "MISLEADING_DISCOUNT",
      "SUSPICIOUS_DISCOUNT",
    ].includes(a),
  );

  const shouldQueueForReview = reviewAnomalies.length > 0;
  const reviewReason = shouldQueueForReview
    ? signals
        .filter((s) => reviewAnomalies.includes(s.code))
        .map((s) => s.label)
        .join("; ")
    : null;

  return {
    score: clampedScore,
    grade,
    shouldQueueForReview,
    reviewReason,
    anomalies,
    signals,
  };
}

/**
 * Strips common tracking query parameters to normalize URLs for duplicate detection.
 */
export function canonicalizeAffiliateUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const trackingParams = [
      "tag",
      "ref",
      "ref_",
      "psc",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "affid",
      "affExtParam1",
      "affExtParam2",
    ];
    for (const p of trackingParams) {
      parsed.searchParams.delete(p);
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}`.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

export function normalizeDealTitleForMatch(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
