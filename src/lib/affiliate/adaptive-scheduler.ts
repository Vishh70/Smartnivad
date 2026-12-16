export interface AdaptiveMonitorCandidate {
  id: string;
  dealType: string;
  clicks: number;
  views: number;
  isFeatured: boolean;
  isTrending: boolean;
  isPriceStale: boolean;
  consecutiveFailures: number;
  lastCheckedAt: Date | null;
  updatedAt: Date;
  expiresAt: Date | null;
  provider?: string | null;
  _count?: {
    wishlistedBy?: number;
    priceAlerts?: number;
    priceHistory?: number;
  };
}

export interface AdaptivePriorityEvaluation {
  eligible: boolean;
  score: number;
  reason: string;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

/**
 * Computes exponential backoff (30m -> 60m -> 120m -> 240m) for failing deals
 * and minimum recheck cooldowns for healthy deals to avoid excessive retailer API calls.
 */
export function evaluateDealMonitorPriority(
  deal: AdaptiveMonitorCandidate,
  nowMs: number = Date.now(),
  options: { force?: boolean } = {},
): AdaptivePriorityEvaluation {
  const failures = deal.consecutiveFailures || 0;
  const lastCheckedMs = deal.lastCheckedAt
    ? new Date(deal.lastCheckedAt).getTime()
    : null;

  const activeAlerts = deal._count?.priceAlerts ?? 0;
  const wishlistCount = deal._count?.wishlistedBy ?? 0;
  const historyPoints = deal._count?.priceHistory ?? 0;

  // Exponential backoff on repeated failures
  if (!options.force && failures > 0 && lastCheckedMs !== null) {
    const backoffMinutes = 30 * Math.pow(2, Math.min(failures - 1, 4));
    if (nowMs - lastCheckedMs < backoffMinutes * MINUTE_MS) {
      return {
        eligible: false,
        score: -1,
        reason: `backoff_${backoffMinutes}m`,
      };
    }
  }

  // Cooldown guard so healthy deals are not polled too aggressively
  const isHighPriority =
    activeAlerts > 0 ||
    wishlistCount > 0 ||
    deal.dealType === "HOT" ||
    deal.isTrending;
  const minCooldownMs = (isHighPriority ? 15 : 60) * MINUTE_MS;

  if (
    !options.force &&
    failures === 0 &&
    !deal.isPriceStale &&
    lastCheckedMs !== null &&
    nowMs - lastCheckedMs < minCooldownMs
  ) {
    return {
      eligible: false,
      score: -1,
      reason: "cooldown_active",
    };
  }

  let score = 0;

  // 1. Freshness: never-checked deals get priority, otherwise age in hours (capped)
  if (lastCheckedMs === null) {
    score += 120;
  } else {
    const hoursSinceCheck = Math.max(0, (nowMs - lastCheckedMs) / HOUR_MS);
    score += Math.min(hoursSinceCheck * 6, 120);
  }

  // 2. Active user demand: price alerts and wishlists
  score += Math.min(activeAlerts * 25, 100);
  score += Math.min(wishlistCount * 8, 64);

  // 3. Popularity & storefront prominence
  score += Math.min((deal.clicks || 0) * 0.5, 40);
  score += Math.min((deal.views || 0) * 0.05, 15);
  if (deal.isTrending) score += 20;
  if (deal.isFeatured) score += 12;
  if (deal.dealType === "HOT") score += 18;

  // 4. Price volatility: deals with prior price changes get monitored more closely
  if (historyPoints > 1) {
    score += Math.min((historyPoints - 1) * 5, 30);
  }

  // 5. Stale recovery or imminent expiration
  if (deal.isPriceStale) score += 35;
  if (deal.expiresAt) {
    const msToExpiry = new Date(deal.expiresAt).getTime() - nowMs;
    if (msToExpiry <= 0) {
      score += 200; // Immediately mark expired
    } else if (msToExpiry <= 24 * HOUR_MS) {
      score += 30;
    }
  }

  return {
    eligible: true,
    score: Math.round(score * 100) / 100,
    reason:
      activeAlerts > 0
        ? "alert_watched"
        : isHighPriority
          ? "high_demand"
          : "standard",
  };
}

/**
 * Minimum spacing between requests to the same affiliate provider to honor API rate limits.
 */
export function getProviderMinSpacingMs(providerId?: string | null): number {
  const normalized = (providerId || "").toUpperCase();
  if (normalized === "AMAZON") return 1100; // Amazon Creators API ~1 req/s
  if (normalized === "FLIPKART") return 550; // Flipkart Affiliate ~2 req/s
  return 400;
}
