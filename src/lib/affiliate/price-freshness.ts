export type PriceFreshnessStatus =
  | "VERIFIED"
  | "STALE"
  | "UNAVAILABLE"
  | "EXPIRED";

export interface PriceFreshnessInput {
  dealType?: string | null;
  expiresAt?: Date | string | null;
  inStock?: boolean | null;
  isPriceStale?: boolean | null;
  consecutiveFailures?: number | null;
  lastCheckedAt?: Date | string | null;
  lastSuccessfulCheckAt?: Date | string | null;
}

const STALE_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Classifies a deal's price state cleanly into EXPIRED, UNAVAILABLE, STALE, or VERIFIED.
 * Never treats unverified/stale data as verified live prices.
 */
export function getDealPriceStatus(
  deal: PriceFreshnessInput,
  nowMs: number = Date.now(),
): {
  status: PriceFreshnessStatus;
  label: string;
} {
  const expiresMs = deal.expiresAt ? new Date(deal.expiresAt).getTime() : null;
  if (
    deal.dealType === "EXPIRED" ||
    (expiresMs !== null && Number.isFinite(expiresMs) && expiresMs <= nowMs)
  ) {
    return { status: "EXPIRED", label: "Expired" };
  }

  if (deal.inStock === false) {
    return { status: "UNAVAILABLE", label: "Out of Stock" };
  }

  const failures = deal.consecutiveFailures ?? 0;
  const lastSuccessMs = deal.lastSuccessfulCheckAt
    ? new Date(deal.lastSuccessfulCheckAt).getTime()
    : null;
  const hasBeenCheckedBefore = Boolean(deal.lastCheckedAt);
  const isOverdue =
    hasBeenCheckedBefore &&
    (lastSuccessMs === null || nowMs - lastSuccessMs > STALE_AGE_MS);

  if (deal.isPriceStale || failures >= 2 || isOverdue) {
    return { status: "STALE", label: "Price Unverified" };
  }

  return { status: "VERIFIED", label: "Verified Price" };
}
