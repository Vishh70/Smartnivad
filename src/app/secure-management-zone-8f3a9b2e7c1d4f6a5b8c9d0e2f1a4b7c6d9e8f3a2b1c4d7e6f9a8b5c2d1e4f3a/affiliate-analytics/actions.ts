"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin-audit";
import { validateSafeRedirectUrl } from "@/lib/affiliate/url-safety";

const ADMIN_AFF =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a/affiliate-analytics";

const linkSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().trim().min(2),
  baseUrl: z.string().trim().url(),
  trackingParam: z.string().trim().min(1).max(40),
  trackingId: z.string().trim().min(1).max(80),
  notes: z.string().trim().optional().nullable(),
});

export async function createAffiliateLinkAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = linkSchema.safeParse({
    storeId: String(formData.get("storeId") || ""),
    name: String(formData.get("name") || ""),
    baseUrl: String(formData.get("baseUrl") || ""),
    trackingParam: String(formData.get("trackingParam") || ""),
    trackingId: String(formData.get("trackingId") || ""),
    notes: String(formData.get("notes") || "").trim() || null,
  });

  if (!parsed.success)
    throw new Error(
      parsed.error.issues[0]?.message || "Invalid affiliate config",
    );
  const safeUrl = validateSafeRedirectUrl(parsed.data.baseUrl);
  if (!safeUrl) throw new Error("Unsafe base URL");

  const created = await prisma.affiliateLink.create({
    data: {
      storeId: parsed.data.storeId,
      name: parsed.data.name,
      baseUrl: safeUrl.toString(),
      trackingParam: parsed.data.trackingParam,
      trackingId: parsed.data.trackingId,
      notes: parsed.data.notes,
      isActive: true,
    },
  });

  await logAdminAction({
    adminEmail: admin.email,
    action: "CREATE_AFFILIATE_LINK",
    entityType: "AffiliateLink",
    entityId: created.id,
    details: { name: created.name, trackingParam: created.trackingParam },
  });

  revalidatePath(ADMIN_AFF);
}

export async function toggleAffiliateLinkAction(id: string) {
  const admin = await requireAdmin();
  const link = await prisma.affiliateLink.findUnique({ where: { id } });
  if (!link) return;

  await prisma.affiliateLink.update({
    where: { id },
    data: { isActive: !link.isActive },
  });

  await logAdminAction({
    adminEmail: admin.email,
    action: "TOGGLE_AFFILIATE_LINK",
    entityType: "AffiliateLink",
    entityId: id,
    details: { isActive: !link.isActive },
  });

  revalidatePath(ADMIN_AFF);
}

export async function deleteAffiliateLinkAction(id: string) {
  const admin = await requireAdmin();
  await prisma.affiliateLink.delete({ where: { id } });
  await logAdminAction({
    adminEmail: admin.email,
    action: "DELETE_AFFILIATE_LINK",
    entityType: "AffiliateLink",
    entityId: id,
  });
  revalidatePath(ADMIN_AFF);
}
