"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PublishStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin-audit";

const ADMIN_SALES =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a/sales";

const saleSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().optional().nullable(),
  storeId: z.string().optional().nullable(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  isFeatured: z.boolean().optional(),
});

export async function createSaleEventAction(formData: FormData) {
  const admin = await requireAdmin();
  const raw = {
    title: String(formData.get("title") || ""),
    description: String(formData.get("description") || "").trim() || null,
    storeId: String(formData.get("storeId") || "").trim() || null,
    startDate: String(formData.get("startDate") || ""),
    endDate: String(formData.get("endDate") || ""),
    isFeatured: formData.get("isFeatured") === "on",
  };

  const parsed = saleSchema.safeParse(raw);
  if (!parsed.success)
    throw new Error(parsed.error.issues[0]?.message || "Invalid sale event");

  const slugBase = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 80);

  const created = await prisma.saleEvent.create({
    data: {
      slug: `${slugBase}-${Date.now().toString(36)}`,
      title: parsed.data.title,
      description: parsed.data.description,
      storeId: parsed.data.storeId,
      startDate: new Date(parsed.data.startDate),
      endDate: new Date(parsed.data.endDate),
      isFeatured: parsed.data.isFeatured ?? false,
      status: PublishStatus.PUBLISHED,
    },
  });

  await logAdminAction({
    adminEmail: admin.email,
    action: "CREATE_SALE_EVENT",
    entityType: "SaleEvent",
    entityId: created.id,
    details: { title: created.title },
  });

  revalidatePath(ADMIN_SALES);
  revalidatePath("/sales");
  revalidatePath("/");
}

export async function deleteSaleEventAction(id: string) {
  const admin = await requireAdmin();
  await prisma.saleEvent.delete({ where: { id } });
  await logAdminAction({
    adminEmail: admin.email,
    action: "DELETE_SALE_EVENT",
    entityType: "SaleEvent",
    entityId: id,
  });
  revalidatePath(ADMIN_SALES);
  revalidatePath("/sales");
}
