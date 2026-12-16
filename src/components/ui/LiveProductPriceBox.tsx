"use client";

import { useLiveDealsSync } from "@/hooks/useLiveDealsSync";
import { formatNumber } from "@/lib/format";
import { getDealPriceStatus } from "@/lib/affiliate/price-freshness";
import type { DealCardProduct } from "@/components/sections/ProductCard";

interface LiveProductPriceBoxProps {
  initialDeal: DealCardProduct & {
    lastSuccessfulCheckAt?: Date | string | null;
    consecutiveFailures?: number | null;
  };
}

export function LiveProductPriceBox({ initialDeal }: LiveProductPriceBoxProps) {
  const { syncedDeals, isLiveConnected, lastUpdatedAt } = useLiveDealsSync([
    initialDeal,
  ]);
  const deal = syncedDeals[0] || initialDeal;
  const currentPrice = deal.currentPrice ?? 0;
  const originalPrice = deal.originalPrice ?? 0;
  const discount = deal.discount ?? 0;

  const priceLabel = `₹${formatNumber(currentPrice)}`;
  const hasOriginal = originalPrice > currentPrice;
  const origLabel = hasOriginal ? `₹${formatNumber(originalPrice)}` : "";
  const totalSavings = hasOriginal
    ? Math.round(originalPrice - currentPrice)
    : 0;

  const freshness = getDealPriceStatus(deal);

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 mb-4">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            <span>Offer Price</span>
            {isLiveConnected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-3xl sm:text-4xl font-black text-slate-900">
              {priceLabel}
            </span>
            {origLabel && (
              <del className="text-base sm:text-lg text-slate-400">
                {origLabel}
              </del>
            )}
            {discount > 0 && freshness.status !== "STALE" && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                {discount}% OFF
              </span>
            )}
          </div>
          {totalSavings > 0 && (
            <p className="text-xs font-semibold text-emerald-700 mt-1">
              Total Savings: ₹{formatNumber(totalSavings)}
            </p>
          )}
          {lastUpdatedAt && (
            <p className="text-[11px] text-blue-700 font-medium mt-1">
              Price updated live just now
            </p>
          )}
        </div>

        {freshness.status === "STALE" && (
          <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded">
            Price pending re-verification
          </span>
        )}
        {freshness.status === "UNAVAILABLE" && (
          <span className="text-xs font-semibold text-red-700 bg-red-100 px-2.5 py-1 rounded">
            Currently out of stock
          </span>
        )}
      </div>
    </div>
  );
}
