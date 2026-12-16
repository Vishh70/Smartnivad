"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PublishStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin-audit";
import { validateSafeRedirectUrl } from "@/lib/affiliate/url-safety";

const ADMIN_COUPONS =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a/coupons";

const couponSchema = z.object({
  title: z.string().trim().min(3),
  code: z.string().trim().optional().nullable(),
  discountText: z.string().trim().min(2),
  description: z.string().trim().optional().nullable(),
  terms: z.string().trim().optional().nullable(),
  instructions: z.string().trim().optional().nullable(),
  affiliateUrl: z.string().trim().url(),
  storeId: z.string().min(1),
  categoryId: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isVerified: z.boolean().optional(),
});

export async function createCouponAction(formData: FormData) {
  const admin = await requireAdmin();
  const raw = {
    title: String(formData.get("title") || ""),
    code: String(formData.get("code") || "").trim() || null,
    discountText: String(formData.get("discountText") || ""),
    description: String(formData.get("description") || "").trim() || null,
    terms: String(formData.get("terms") || "").trim() || null,
    instructions: String(formData.get("instructions") || "").trim() || null,
    affiliateUrl: String(formData.get("affiliateUrl") || ""),
    storeId: String(formData.get("storeId") || ""),
    categoryId: String(formData.get("categoryId") || "").trim() || null,
    expiresAt: String(formData.get("expiresAt") || "").trim() || null,
    isVerified: formData.get("isVerified") === "on",
  };

  const parsed = couponSchema.safeParse(raw);
  if (!parsed.success)
    throw new Error(parsed.error.issues[0]?.message || "Invalid coupon input");

  const safeUrl = validateSafeRedirectUrl(parsed.data.affiliateUrl);
  if (!safeUrl) throw new Error("Unsafe affiliate redirect URL");

  const slugBase = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 80);
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  const created = await prisma.coupon.create({
    data: {
      slug,
      title: parsed.data.title,
      code: parsed.data.code,
      discountText: parsed.data.discountText,
      description: parsed.data.description,
      terms: parsed.data.terms,
      instructions: parsed.data.instructions,
      isVerified: parsed.data.isVerified ?? true,
      affiliateUrl: safeUrl.toString(),
      storeId: parsed.data.storeId,
      categoryId: parsed.data.categoryId,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      status: PublishStatus.PUBLISHED,
    },
  });

  await logAdminAction({
    adminEmail: admin.email,
    action: "CREATE_COUPON",
    entityType: "Coupon",
    entityId: created.id,
    details: { title: created.title, code: created.code },
  });

  revalidatePath(ADMIN_COUPONS);
  revalidatePath("/coupons");
  revalidatePath("/");
}

export async function toggleCouponStatusAction(id: string) {
  const admin = await requireAdmin();
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) return;

  const nextStatus =
    coupon.status === PublishStatus.PUBLISHED
      ? PublishStatus.DRAFT
      : PublishStatus.PUBLISHED;

  await prisma.coupon.update({ where: { id }, data: { status: nextStatus } });
  await logAdminAction({
    adminEmail: admin.email,
    action: "TOGGLE_COUPON_STATUS",
    entityType: "Coupon",
    entityId: id,
    details: { status: nextStatus },
  });

  revalidatePath(ADMIN_COUPONS);
  revalidatePath("/coupons");
}

export async function deleteCouponAction(id: string) {
  const admin = await requireAdmin();
  await prisma.coupon.delete({ where: { id } });
  await logAdminAction({
    adminEmail: admin.email,
    action: "DELETE_COUPON",
    entityType: "Coupon",
    entityId: id,
  });
  revalidatePath(ADMIN_COUPONS);
  revalidatePath("/coupons");
}
