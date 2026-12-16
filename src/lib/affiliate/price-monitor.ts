import { prisma } from "@/lib/prisma";
import { getProvider, resolveProviderByUrl } from "./registry";
import { DealType, PublishStatus } from "@prisma/client";
import {
  dispatchUserNotifications,
  type NotificationDispatchItem,
} from "@/lib/notifications";
import {
  evaluateDealMonitorPriority,
  getProviderMinSpacingMs,
} from "./adaptive-scheduler";
import {
  getDealPriceStatus,
  type PriceFreshnessStatus,
} from "./price-freshness";
import { evaluateDealQualityAndRisk } from "./deal-verifier";
import {
  getAdminRealtimeChannel,
  PUBLIC_DEALS_CHANNEL,
  publishRealtimeEvent,
} from "@/lib/realtime";

export interface PriceMonitorResult {
  processed: number;
  skippedCooldown: number;
  updated: number;
  unchanged: number;
  failed: number;
  expired: number;
  durationMs: number;
  items: Array<{
    dealId: string;
    title: string;
    status: string;
    freshnessStatus: PriceFreshnessStatus;
    oldPrice: number;
    newPrice?: number;
    failures: number;
    priorityScore?: number;
  }>;
}

const MUTEX_KEY = "cron_price_monitor_lock";
const LOCK_EXPIRY_MS = 3 * 60 * 1000; // 3 minutes lock expiry

/**
 * Acquire concurrency lock to prevent overlapping runs on serverless/cron invocations
 */
async function acquireLock(): Promise<boolean> {
  try {
    const existing = await prisma.platformSetting.findUnique({
      where: { key: MUTEX_KEY },
    });

    const now = Date.now();
    if (existing) {
      const lockTime = parseInt(existing.value, 10);
      if (!isNaN(lockTime) && now - lockTime < LOCK_EXPIRY_MS) {
        // Lock still valid and running
        return false;
      }
      // Stale lock, overwrite
      await prisma.platformSetting.update({
        where: { key: MUTEX_KEY },
        data: { value: now.toString() },
      });
      return true;
    }

    await prisma.platformSetting.create({
      data: { key: MUTEX_KEY, value: now.toString() },
    });
    return true;
  } catch {
    // If setting table is locked or unreachable, proceed cautiously
    return true;
  }
}

async function releaseLock(): Promise<void> {
  try {
    await prisma.platformSetting.deleteMany({
      where: { key: MUTEX_KEY },
    });
  } catch {
    // Ignore error on lock release
  }
}

/**
 * Upgrade price monitoring engine with approved provider interfaces,
 * bounded batching, exponential failure backoff, price safety, and stale detection.
 */
export async function runPriceMonitoring(
  batchLimit = 15,
  options: { force?: boolean } = {},
): Promise<PriceMonitorResult> {
  const startTime = performance.now();
  const locked = await acquireLock();
  if (!locked) {
    console.warn(
      "[PriceMonitor] Overlapping cron run detected. Aborting this run.",
    );
    return {
      processed: 0,
      skippedCooldown: 0,
      updated: 0,
      unchanged: 0,
      failed: 0,
      expired: 0,
      durationMs: 0,
      items: [],
    };
  }

  const boundedLimit = Math.min(Math.max(batchLimit, 1), 30);
  const candidatePoolLimit = Math.min(boundedLimit * 4, 120);
  const now = new Date();
  const nowMs = now.getTime();
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  try {
    // 1. Fetch candidate pool and rank adaptively by demand, volatility, and freshness
    const candidates = await prisma.deal.findMany({
      where: {
        status: PublishStatus.PUBLISHED,
        dealType: { in: [DealType.LIVE, DealType.HOT] },
        consecutiveFailures: { lt: 5 }, // Circuit-breaker: skip permanently broken deals
      },
      include: {
        store: true,
        _count: {
          select: {
            wishlistedBy: true,
            priceAlerts: { where: { isActive: true } },
            priceHistory: true,
          },
        },
      },
      orderBy: [{ lastCheckedAt: "asc" }, { updatedAt: "asc" }],
      take: candidatePoolLimit,
    });

    const scoredCandidates = candidates
      .map((deal) => ({
        deal,
        evaluation: evaluateDealMonitorPriority(deal, nowMs, options),
      }))
      .filter((entry) => entry.evaluation.eligible)
      .sort((a, b) => b.evaluation.score - a.evaluation.score);

    const skippedCooldown = candidates.length - scoredCandidates.length;
    const selected = scoredCandidates.slice(0, boundedLimit);

    let updated = 0;
    let unchanged = 0;
    let failed = 0;
    let expired = 0;
    const items: PriceMonitorResult["items"] = [];
    const lastProviderRequestAt = new Map<string, number>();

    for (const { deal, evaluation } of selected) {
      const dealStart = performance.now();
      let status = "Unchanged";
      let errorMessage: string | null = null;
      let verifiedNewPrice: number | null = null;
      let newOriginalPrice: number | null = null;
      let inStock = deal.inStock;
      let freshnessStatus: PriceFreshnessStatus = getDealPriceStatus(
        deal,
        nowMs,
      ).status;

      // 2. Check Expiry Date
      if (deal.expiresAt && now > deal.expiresAt) {
        await prisma.deal.update({
          where: { id: deal.id },
          data: {
            dealType: DealType.EXPIRED,
            lastCheckedAt: now,
          },
        });
        expired++;
        freshnessStatus = "EXPIRED";
        items.push({
          dealId: deal.id,
          title: deal.title,
          status: "Expired",
          freshnessStatus,
          oldPrice: deal.currentPrice,
          failures: deal.consecutiveFailures,
          priorityScore: evaluation.score,
        });
        void publishRealtimeEvent(PUBLIC_DEALS_CHANNEL, "deal_updated", {
          id: deal.id,
          slug: deal.slug,
          dealType: DealType.EXPIRED,
          inStock: deal.inStock,
          isPriceStale: deal.isPriceStale,
          currentPrice: deal.currentPrice,
          originalPrice: deal.originalPrice,
          discount: deal.discount,
          updatedAt: now.toISOString(),
        });
        continue;
      }

      // 3. Resolve Provider and honor per-provider rate limits
      const provider =
        getProvider(deal.provider) ||
        getProvider(deal.store?.name) ||
        resolveProviderByUrl(deal.affiliateUrl);

      const providerKey = provider?.id || "FALLBACK";
      const minSpacing = getProviderMinSpacingMs(providerKey);
      const lastCall = lastProviderRequestAt.get(providerKey);
      if (lastCall) {
        const waitMs = minSpacing - (Date.now() - lastCall);
        if (waitMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
      }
      lastProviderRequestAt.set(providerKey, Date.now());

      try {
        if (provider) {
          const identifier = deal.externalId || deal.affiliateUrl;
          const details = await provider.getProductDetails(identifier);

          if (
            details &&
            typeof details.currentPrice === "number" &&
            details.currentPrice > 0
          ) {
            verifiedNewPrice = details.currentPrice;
            newOriginalPrice = details.originalPrice || null;
            inStock = details.inStock;
          }
        }

        // If provider returned null and external scraper is enabled as fallback
        if (!verifiedNewPrice && deal.affiliateUrl) {
          const { scrapePrice } = await import("@/lib/scraper");
          const scraped = await scrapePrice(
            deal.affiliateUrl,
            deal.store?.name || "",
          );
          if (typeof scraped === "number" && scraped > 0) {
            verifiedNewPrice = scraped;
          }
        }

        // 4. Process Verified Price or Handle Failure
        if (verifiedNewPrice && verifiedNewPrice > 0) {
          const isPriceDifferent =
            Math.abs(verifiedNewPrice - deal.currentPrice) >= 0.01;

          let originalPrice = deal.originalPrice;
          if (newOriginalPrice && newOriginalPrice >= verifiedNewPrice) {
            originalPrice = newOriginalPrice;
          } else if (originalPrice < verifiedNewPrice) {
            originalPrice = verifiedNewPrice;
          }

          const discount =
            originalPrice > verifiedNewPrice
              ? Math.round(
                  ((originalPrice - verifiedNewPrice) / originalPrice) * 100,
                )
              : 0;

          if (isPriceDifferent) {
            const pendingNotifications: NotificationDispatchItem[] = [];
            const recentHistory = await prisma.priceHistory.findMany({
              where: { dealId: deal.id },
              orderBy: { capturedAt: "desc" },
              take: 10,
              select: { price: true, originalPrice: true, capturedAt: true },
            });

            const quality = evaluateDealQualityAndRisk(
              {
                currentPrice: verifiedNewPrice!,
                originalPrice,
                discount,
                inStock,
                dealType: deal.dealType,
                isPriceStale: false,
                consecutiveFailures: 0,
                lastCheckedAt: now,
                lastSuccessfulCheckAt: now,
                rating: deal.rating,
                reviewCount: deal.reviewCount,
                priceHistory: [...recentHistory].reverse(),
              },
              nowMs,
            );

            // Price changed! Transactionally update deal and append PriceHistory
            await prisma.$transaction(async (tx) => {
              await tx.deal.update({
                where: { id: deal.id },
                data: {
                  currentPrice: verifiedNewPrice!,
                  originalPrice,
                  discount,
                  inStock,
                  lastCheckedAt: now,
                  lastSuccessfulCheckAt: now,
                  consecutiveFailures: 0,
                  isPriceStale: false,
                  ...(quality.shouldQueueForReview
                    ? {
                        reviewQueue: true,
                        reviewReason: quality.reviewReason,
                      }
                    : {}),
                },
              });

              await tx.priceHistory.create({
                data: {
                  dealId: deal.id,
                  price: verifiedNewPrice!,
                  originalPrice,
                  discount,
                  capturedAt: now,
                },
              });

              // Collect active price drop alerts if price dropped to or below target
              // Suppress alert blasts when deal is flagged as an anomalous glitch drop
              if (
                verifiedNewPrice! < deal.currentPrice &&
                !quality.anomalies.includes("EXTREME_PRICE_DROP")
              ) {
                const matchingAlerts = await tx.priceAlert.findMany({
                  where: {
                    dealId: deal.id,
                    isActive: true,
                    targetPrice: { gte: verifiedNewPrice! },
                  },
                });

                if (matchingAlerts.length > 0) {
                  for (const alert of matchingAlerts) {
                    pendingNotifications.push({
                      userId: alert.userId,
                      title: `Price Drop: ${deal.title.slice(0, 60)}`,
                      message: `Dropped to ₹${verifiedNewPrice!.toLocaleString("en-IN")} (your target: ₹${alert.targetPrice.toLocaleString("en-IN")}).`,
                      link: `/product/${deal.slug}`,
                    });
                  }

                  await tx.priceAlert.updateMany({
                    where: { id: { in: matchingAlerts.map((a) => a.id) } },
                    data: { isActive: false, triggeredAt: now },
                  });
                }

                // Also notify wishlist users on notable price drops (>= 10%)
                const dropPct =
                  deal.currentPrice > 0
                    ? ((deal.currentPrice - verifiedNewPrice!) /
                        deal.currentPrice) *
                      100
                    : 0;
                if (dropPct >= 10) {
                  const wishers = await tx.wishlistItem.findMany({
                    where: { dealId: deal.id },
                    select: { userId: true },
                  });
                  const alertedUsers = new Set(
                    matchingAlerts.map((a) => a.userId),
                  );
                  for (const w of wishers) {
                    if (!alertedUsers.has(w.userId)) {
                      pendingNotifications.push({
                        userId: w.userId,
                        title: `Wishlist Drop: ${deal.title.slice(0, 56)}`,
                        message: `Saved deal dropped ${Math.round(dropPct)}% to ₹${verifiedNewPrice!.toLocaleString("en-IN")}.`,
                        link: `/product/${deal.slug}`,
                      });
                    }
                  }
                }
              }
            });

            if (pendingNotifications.length > 0) {
              await dispatchUserNotifications(pendingNotifications);
            }

            freshnessStatus = inStock ? "VERIFIED" : "UNAVAILABLE";
            status = "PriceUpdated";
            updated++;

            void publishRealtimeEvent(PUBLIC_DEALS_CHANNEL, "deal_updated", {
              id: deal.id,
              slug: deal.slug,
              currentPrice: verifiedNewPrice!,
              originalPrice,
              discount,
              inStock,
              dealType: deal.dealType,
              isPriceStale: false,
              lastCheckedAt: now.toISOString(),
              updatedAt: now.toISOString(),
            });
          } else {
            const stockChanged = inStock !== deal.inStock;
            // Price verified unchanged
            await prisma.deal.update({
              where: { id: deal.id },
              data: {
                inStock,
                lastCheckedAt: now,
                lastSuccessfulCheckAt: now,
                consecutiveFailures: 0,
                isPriceStale: false,
              },
            });
            freshnessStatus = inStock ? "VERIFIED" : "UNAVAILABLE";
            status = "Unchanged";
            unchanged++;

            if (stockChanged || deal.isPriceStale) {
              void publishRealtimeEvent(PUBLIC_DEALS_CHANNEL, "deal_updated", {
                id: deal.id,
                slug: deal.slug,
                currentPrice: deal.currentPrice,
                originalPrice: deal.originalPrice,
                discount: deal.discount,
                inStock,
                dealType: deal.dealType,
                isPriceStale: false,
                lastCheckedAt: now.toISOString(),
                updatedAt: now.toISOString(),
              });
            }
          }
        } else {
          // Failed to obtain price - DO NOT overwrite existing valid price!
          const newFailures = deal.consecutiveFailures + 1;
          const isStale =
            !deal.lastSuccessfulCheckAt ||
            now.getTime() - deal.lastSuccessfulCheckAt.getTime() >
              TWENTY_FOUR_HOURS_MS ||
            newFailures >= 2;

          const isCircuitBroken = newFailures >= 5;

          await prisma.deal.update({
            where: { id: deal.id },
            data: {
              lastCheckedAt: now,
              consecutiveFailures: newFailures,
              isPriceStale: isStale, // Mark price stale on repeated failures or age > 24h
              // DO NOT mark expired or out of stock solely because requests failed!
              // Stock status is only updated when supported by an explicit provider response.
              reviewQueue: isCircuitBroken ? true : deal.reviewQueue,
              reviewReason: isCircuitBroken
                ? "5 consecutive provider check failures - price marked stale for admin verification"
                : deal.reviewReason,
            },
          });

          freshnessStatus = isStale ? "STALE" : freshnessStatus;
          status = isCircuitBroken ? "StaleQueuedForReview" : "FailedCheck";
          errorMessage = "Provider returned no price or product unreachable";
          failed++;
        }
      } catch (err: unknown) {
        status = "Error";
        errorMessage = err instanceof Error ? err.message : String(err);
        failed++;

        const newFailures = deal.consecutiveFailures + 1;
        const isCircuitBroken = newFailures >= 5;

        await prisma.deal.update({
          where: { id: deal.id },
          data: {
            lastCheckedAt: now,
            consecutiveFailures: newFailures,
            isPriceStale: true,
            // Do not mark out of stock or expired solely due to request failure!
            reviewQueue: isCircuitBroken ? true : deal.reviewQueue,
            reviewReason: isCircuitBroken
              ? "5 consecutive provider check exceptions - price marked stale for admin review"
              : deal.reviewReason,
          },
        });
        freshnessStatus = "STALE";
      }

      const durationSec = (performance.now() - dealStart) / 1000;

      // 5. Write to AutomationLog
      await prisma.automationLog.create({
        data: {
          dealId: deal.id,
          store: deal.store?.name || "Unknown",
          status,
          oldPrice: deal.currentPrice,
          newPrice: verifiedNewPrice || null,
          duration: parseFloat(durationSec.toFixed(2)),
          errorMessage,
        },
      });

      items.push({
        dealId: deal.id,
        title: deal.title,
        status,
        freshnessStatus,
        oldPrice: deal.currentPrice,
        newPrice: verifiedNewPrice || undefined,
        failures: deal.consecutiveFailures,
        priorityScore: evaluation.score,
      });
    }

    const totalDurationMs = Math.round(performance.now() - startTime);

    void publishRealtimeEvent(
      getAdminRealtimeChannel(),
      "price_monitor_completed",
      {
        processed: selected.length,
        skippedCooldown,
        updated,
        unchanged,
        failed,
        expired,
        durationMs: totalDurationMs,
      },
      "admin:ops",
    );

    return {
      processed: selected.length,
      skippedCooldown,
      updated,
      unchanged,
      failed,
      expired,
      durationMs: totalDurationMs,
      items,
    };
  } finally {
    await releaseLock();
  }
}
