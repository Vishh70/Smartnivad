import { prisma } from "@/lib/prisma";
import { getAllConfigStatuses } from "@/lib/affiliate/registry";
import { isSupabaseRealtimeConfigured } from "@/lib/realtime";
import { isWebPushConfigured } from "@/lib/push";

export interface AdminLiveSnapshot {
  systemHealth: {
    databaseConnected: boolean;
    supabaseRealtimeConfigured: boolean;
    webPushConfigured: boolean;
    geminiConfigured: boolean;
    timestamp: string;
  };
  priceMonitor: {
    lastCheckedAt: string | null;
    checked24h: number;
    updated24h: number;
    failed24h: number;
    successRate: number;
    staleDealsCount: number;
    reviewQueueCount: number;
    circuitBrokenCount: number;
    mutexLocked: boolean;
  };
  notifications: {
    sent24h: number;
    unreadTotal: number;
    activePriceAlerts: number;
    webPushSubscribers: number;
  };
  socialQueue: {
    pending: number;
    failed: number;
    permanentFailed: number;
  };
  providerUsage: Array<{
    provider: string;
    name: string;
    isConfigured: boolean;
    isPaused: boolean;
    rateLimitPerSecond: number;
  }>;
  recentLogs: Array<{
    id: string;
    dealTitle: string;
    store: string;
    status: string;
    oldPrice: number | null;
    newPrice: number | null;
    duration: number | null;
    checkedAt: string;
  }>;
}

export async function getAdminLiveSnapshot(): Promise<AdminLiveSnapshot> {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    lastRun,
    checked24h,
    updated24h,
    failed24h,
    staleDealsCount,
    reviewQueueCount,
    circuitBrokenCount,
    mutexRow,
    sent24h,
    unreadTotal,
    activePriceAlerts,
    webPushSubscribers,
    socialPending,
    socialFailed,
    socialPermanent,
    recentLogsRaw,
    providerStatuses,
  ] = await Promise.all([
    prisma.automationLog.findFirst({ orderBy: { checkedAt: "desc" } }),
    prisma.automationLog.count({ where: { checkedAt: { gte: last24h } } }),
    prisma.automationLog.count({
      where: { status: "PriceUpdated", checkedAt: { gte: last24h } },
    }),
    prisma.automationLog.count({
      where: {
        status: {
          in: ["Failed", "FailedCheck", "Error", "StaleQueuedForReview"],
        },
        checkedAt: { gte: last24h },
      },
    }),
    prisma.deal.count({ where: { isPriceStale: true } }),
    prisma.deal.count({ where: { reviewQueue: true } }),
    prisma.deal.count({ where: { consecutiveFailures: { gte: 5 } } }),
    prisma.platformSetting.findUnique({
      where: { key: "cron_price_monitor_lock" },
    }),
    prisma.notification.count({ where: { createdAt: { gte: last24h } } }),
    prisma.notification.count({ where: { read: false } }),
    prisma.priceAlert.count({ where: { isActive: true } }),
    prisma.notificationPreference.count({ where: { webPushEnabled: true } }),
    prisma.socialPostQueue.count({
      where: { status: { in: ["PENDING", "POSTING"] } },
    }),
    prisma.socialPostQueue.count({ where: { status: "FAILED" } }),
    prisma.socialPostQueue.count({ where: { status: "FAILED_PERMANENT" } }),
    prisma.automationLog.findMany({
      orderBy: { checkedAt: "desc" },
      take: 8,
      include: { deal: { select: { title: true } } },
    }),
    getAllConfigStatuses(),
  ]);

  const lockTs = mutexRow ? Number(mutexRow.value) : NaN;
  const mutexLocked =
    Number.isFinite(lockTs) && Date.now() - lockTs < 3 * 60 * 1000;

  const successRate =
    checked24h > 0
      ? Math.round(((checked24h - failed24h) / checked24h) * 100)
      : 100;

  return {
    systemHealth: {
      databaseConnected: true,
      supabaseRealtimeConfigured: isSupabaseRealtimeConfigured(),
      webPushConfigured: isWebPushConfigured(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    },
    priceMonitor: {
      lastCheckedAt: lastRun ? lastRun.checkedAt.toISOString() : null,
      checked24h,
      updated24h,
      failed24h,
      successRate,
      staleDealsCount,
      reviewQueueCount,
      circuitBrokenCount,
      mutexLocked,
    },
    notifications: {
      sent24h,
      unreadTotal,
      activePriceAlerts,
      webPushSubscribers,
    },
    socialQueue: {
      pending: socialPending,
      failed: socialFailed,
      permanentFailed: socialPermanent,
    },
    providerUsage: providerStatuses.map((p) => ({
      provider: p.provider,
      name: p.name,
      isConfigured: p.isConfigured,
      isPaused: p.isPaused,
      rateLimitPerSecond: p.rateLimitPerSecond,
    })),
    recentLogs: recentLogsRaw.map((log) => ({
      id: log.id,
      dealTitle: log.deal.title,
      store: log.store,
      status: log.status,
      oldPrice: log.oldPrice,
      newPrice: log.newPrice,
      duration: log.duration,
      checkedAt: log.checkedAt.toISOString(),
    })),
  };
}
