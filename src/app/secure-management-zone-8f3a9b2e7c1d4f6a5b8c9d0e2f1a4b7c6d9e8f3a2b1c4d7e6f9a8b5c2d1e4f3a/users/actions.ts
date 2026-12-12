"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin-audit";

const ADMIN_USERS =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a/users";

export async function toggleUserRoleAction(userId: string) {
  const admin = await requireAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;

  const nextRole = user.role === Role.ADMIN ? Role.USER : Role.ADMIN;
  await prisma.user.update({ where: { id: userId }, data: { role: nextRole } });

  await logAdminAction({
    adminEmail: admin.email,
    action: "CHANGE_USER_ROLE",
    entityType: "User",
    entityId: userId,
    details: { email: user.email, nextRole },
  });

  revalidatePath(ADMIN_USERS);
}
