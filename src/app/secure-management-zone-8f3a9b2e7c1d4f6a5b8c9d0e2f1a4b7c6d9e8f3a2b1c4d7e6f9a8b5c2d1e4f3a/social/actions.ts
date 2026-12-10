"use server";

import { revalidatePath } from "next/cache";
import { SocialPlatform } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enqueuePost } from "@/lib/social/queue";
import { processSocialQueue } from "@/lib/social/worker";
import { logAdminAction } from "@/lib/admin-audit";

const ADMIN_SOCIAL =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a/social";

export async function updateSocialSettingsAction(formData: FormData) {
  const admin = await requireAdmin();
  const minDiscount = Math.max(
    0,
    Math.min(95, Number(formData.get("minDiscount") || 20)),
  );

  await prisma.platformSetting.upsert({
    where: { key: "social_min_discount" },
    update: { value: String(minDiscount) },
    create: { key: "social_min_discount", value: String(minDiscount) },
  });

  await logAdminAction({
    adminEmail: admin.email,
    action: "UPDATE_SOCIAL_MIN_DISCOUNT",
    entityType: "PlatformSetting",
    details: { minDiscount },
  });

  revalidatePath(ADMIN_SOCIAL);
}

export async function enqueueDealSocialAction(formData: FormData) {
  const admin = await requireAdmin();
  const dealId = String(formData.get("dealId") || "");
  const platform = String(
    formData.get("platform") || "TELEGRAM",
  ) as SocialPlatform;

  if (!dealId) throw new Error("Select a deal to enqueue");

  await enqueuePost(dealId, platform);

  await logAdminAction({
    adminEmail: admin.email,
    action: "ENQUEUE_SOCIAL_POST",
    entityType: "SocialPostQueue",
    entityId: dealId,
    details: { platform },
  });

  revalidatePath(ADMIN_SOCIAL);
}

export async function runSocialWorkerNowAction() {
  const admin = await requireAdmin();
  const res = await processSocialQueue();

  await logAdminAction({
    adminEmail: admin.email,
    action: "RUN_SOCIAL_WORKER",
    entityType: "SocialPostQueue",
    details: res,
  });

  revalidatePath(ADMIN_SOCIAL);
}

export async function retrySocialJobAction(id: string) {
  const admin = await requireAdmin();
  await prisma.socialPostQueue.update({
    where: { id },
    data: { status: "PENDING", scheduledAt: new Date(), errorMessage: null },
  });
  await logAdminAction({
    adminEmail: admin.email,
    action: "RETRY_SOCIAL_JOB",
    entityType: "SocialPostQueue",
    entityId: id,
  });
  revalidatePath(ADMIN_SOCIAL);
}
