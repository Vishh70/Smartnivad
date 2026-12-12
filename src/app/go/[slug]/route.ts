import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  applyAffiliateTracking,
  validateSafeRedirectUrl,
} from "@/lib/affiliate/url-safety";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    if (!slug || typeof slug !== "string") {
      return NextResponse.redirect(new URL("/", request.url));
    }

    let rawTargetUrl: string | null = null;
    let entityId: string | null = null;
    let entityType: "DEAL" | "COUPON" | null = null;
    let storeId: string | null = null;

    const deal = await prisma.deal.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: {
        id: true,
        affiliateUrl: true,
        storeId: true,
      },
    });

    if (deal && deal.affiliateUrl) {
      rawTargetUrl = deal.affiliateUrl;
      entityId = deal.id;
      entityType = "DEAL";
      storeId = deal.storeId;
    } else {
      const coupon = await prisma.coupon.findFirst({
        where: { slug, status: "PUBLISHED" },
        select: {
          id: true,
          affiliateUrl: true,
          storeId: true,
        },
      });
      if (coupon && coupon.affiliateUrl) {
        rawTargetUrl = coupon.affiliateUrl;
        entityId = coupon.id;
        entityType = "COUPON";
        storeId = coupon.storeId;
      }
    }

    const parsedSafeUrl = validateSafeRedirectUrl(rawTargetUrl);
    if (!parsedSafeUrl || !entityId) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    // Apply store's active AffiliateLink tracking configuration if configured
    let finalUrl = parsedSafeUrl.toString();
    if (storeId) {
      const activeConfig = await prisma.affiliateLink.findFirst({
        where: { storeId, isActive: true },
        orderBy: { updatedAt: "desc" },
      });
      if (activeConfig) {
        finalUrl = applyAffiliateTracking(
          parsedSafeUrl,
          activeConfig.trackingParam,
          activeConfig.trackingId,
        );
      }
    }

    const { searchParams } = new URL(request.url);
    const source = searchParams.get("source")?.slice(0, 64) || undefined;

    const ip =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const ipHash = crypto.createHash("sha256").update(ip).digest("hex");

    if (entityType === "DEAL") {
      await Promise.all([
        prisma.dealClick.create({
          data: {
            dealId: entityId,
            source,
            path: `/go/${slug}`,
            ipHash,
          },
        }),
        prisma.deal.update({
          where: { id: entityId },
          data: { clicks: { increment: 1 } },
        }),
      ]);
    } else if (entityType === "COUPON") {
      await prisma.coupon.update({
        where: { id: entityId },
        data: { clicks: { increment: 1 } },
      });
    }

    return NextResponse.redirect(finalUrl, 302);
  } catch (error) {
    console.error("Click tracking error:", error);
    return NextResponse.redirect(new URL("/", request.url));
  }
}
