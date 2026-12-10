import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function logAdminAction(params: {
  adminEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminEmail: params.adminEmail,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details
          ? (JSON.parse(
              JSON.stringify(params.details),
            ) as Prisma.InputJsonValue)
          : undefined,
      },
    });
  } catch (error) {
    console.error("[AdminAuditLog] Failed to record audit log:", error);
  }
}
