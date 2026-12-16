import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const prefSchema = z.object({
  emailEnabled: z.boolean().optional(),
  webPushEnabled: z.boolean().optional(),
  whatsappPhone: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/, "Enter a valid phone number with country code")
    .optional()
    .or(z.literal("")),
  whatsappOptIn: z.boolean().optional(),
  telegramOptIn: z.boolean().optional(),
  minDiscount: z.number().int().min(0).max(95).optional(),
  pushSubscription: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const pref = await prisma.notificationPreference.findUnique({
      where: { userId: user.id },
    });
    return NextResponse.json({ preference: pref });
  } catch (err) {
    console.error("[API /notifications/preferences GET] Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch preferences" },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = prefSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid preference payload",
        },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const pref = await prisma.notificationPreference.upsert({
      where: { userId: user.id },
      update: {
        ...(d.emailEnabled !== undefined
          ? { emailEnabled: d.emailEnabled }
          : {}),
        ...(d.webPushEnabled !== undefined
          ? { webPushEnabled: d.webPushEnabled }
          : {}),
        ...(d.whatsappPhone !== undefined
          ? { whatsappPhone: d.whatsappPhone || null }
          : {}),
        ...(d.whatsappOptIn !== undefined
          ? { whatsappOptIn: d.whatsappOptIn }
          : {}),
        ...(d.telegramOptIn !== undefined
          ? { telegramOptIn: d.telegramOptIn }
          : {}),
        ...(d.minDiscount !== undefined ? { minDiscount: d.minDiscount } : {}),
        ...(d.pushSubscription !== undefined
          ? { pushSubscription: d.pushSubscription as Prisma.InputJsonValue }
          : {}),
      },
      create: {
        userId: user.id,
        emailEnabled: d.emailEnabled ?? true,
        webPushEnabled: d.webPushEnabled ?? false,
        whatsappPhone: d.whatsappPhone || null,
        whatsappOptIn: d.whatsappOptIn ?? false,
        telegramOptIn: d.telegramOptIn ?? false,
        minDiscount: d.minDiscount ?? 30,
        pushSubscription: d.pushSubscription
          ? (d.pushSubscription as Prisma.InputJsonValue)
          : undefined,
      },
    });

    return NextResponse.json({ success: true, preference: pref });
  } catch (err) {
    console.error("[API /notifications/preferences PUT] Error:", err);
    return NextResponse.json(
      { error: "Failed to update preferences" },
      { status: 500 },
    );
  }
}
