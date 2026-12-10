import { prisma } from "@/lib/prisma";
import { SocialPlatform } from "@prisma/client";
import { TelegramProvider } from "./providers/telegram";
import { WhatsAppProvider } from "./providers/whatsapp";
import { SocialProvider, ProviderResult } from "./providers/interface";
import { getNextRetryTime } from "./retry";

function getProvider(platform: SocialPlatform): SocialProvider | null {
  switch (platform) {
    case "TELEGRAM":
      return new TelegramProvider();
    case "WHATSAPP":
      return new WhatsAppProvider();
    default:
      return null;
  }
}

export async function getSocialMinDiscount(): Promise<number> {
  try {
    const setting = await prisma.platformSetting.findUnique({
      where: { key: "social_min_discount" },
    });
    const parsed = setting ? Number(setting.value) : 20;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 20;
  } catch {
    return 20;
  }
}

export async function processSocialQueue() {
  if (process.env.SOCIAL_POSTING_ENABLED === "false") {
    return { processed: 0, skippedReason: "SOCIAL_POSTING_ENABLED is false" };
  }

  const minDiscount = await getSocialMinDiscount();

  const pendingPosts = await prisma.socialPostQueue.findMany({
    where: {
      status: {
        in: ["PENDING", "FAILED"],
      },
      scheduledAt: {
        lte: new Date(),
      },
    },
    include: {
      deal: true,
    },
    take: 10,
  });

  if (pendingPosts.length === 0) return { processed: 0 };

  let processedCount = 0;

  for (const post of pendingPosts) {
    // Prevent duplicate social posts if already succeeded earlier
    const alreadySent = await prisma.socialLog.findFirst({
      where: {
        dealId: post.dealId,
        platform: post.platform,
        status: "SUCCESS",
      },
    });

    if (alreadySent) {
      await prisma.socialPostQueue.update({
        where: { id: post.id },
        data: {
          status: "SUCCESS",
          errorMessage: "Duplicate skipped (already sent)",
        },
      });
      continue;
    }

    if ((post.deal.discount ?? 0) < minDiscount) {
      await prisma.socialPostQueue.update({
        where: { id: post.id },
        data: {
          status: "FAILED_PERMANENT",
          errorMessage: `Discount ${post.deal.discount}% is below configured minimum (${minDiscount}%).`,
        },
      });
      continue;
    }

    await prisma.socialPostQueue.update({
      where: { id: post.id },
      data: { status: "POSTING" },
    });

    const startTime = Date.now();
    let result: ProviderResult;

    const provider = getProvider(post.platform);

    try {
      if (provider) {
        result = await provider.publish(post.deal, post);
      } else {
        result = {
          success: false,
          error: `Platform ${post.platform} is not implemented yet.`,
        };
      }
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : "Unknown error during publish";
      result = { success: false, error: message };
    }

    const durationMs = Date.now() - startTime;

    if (result.success) {
      await prisma.$transaction([
        prisma.socialPostQueue.update({
          where: { id: post.id },
          data: {
            status: "SUCCESS",
            postedAt: new Date(),
            errorMessage: null,
          },
        }),
        prisma.socialLog.create({
          data: {
            platform: post.platform,
            dealId: post.dealId,
            status: "SUCCESS",
            response: result.data || {},
            durationMs,
          },
        }),
      ]);
    } else {
      const nextRetry = getNextRetryTime(post.retryCount);
      const isFinalFailure = !nextRetry;
      const finalStatus = isFinalFailure ? "FAILED_PERMANENT" : "FAILED";

      await prisma.$transaction([
        prisma.socialPostQueue.update({
          where: { id: post.id },
          data: {
            status: finalStatus,
            retryCount: post.retryCount + 1,
            errorMessage: result.error,
            scheduledAt: nextRetry || post.scheduledAt,
          },
        }),
        prisma.socialLog.create({
          data: {
            platform: post.platform,
            dealId: post.dealId,
            status: finalStatus,
            error: result.error,
            durationMs,
          },
        }),
      ]);
    }

    processedCount++;
  }

  return { processed: processedCount };
}
