import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  isSafePushEndpoint,
  isWebPushConfigured,
  verifyPublicPushEndpointDns,
} from "@/lib/push";

const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .refine(
      (u) => isSafePushEndpoint(u),
      "Valid public HTTPS push endpoint required",
    ),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(6),
  }),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    configured: isWebPushConfigured(),
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      { error: "Web Push is not configured on this server" },
      { status: 503 },
    );
  }

  try {
    const body = await req.json();
    const parsed = pushSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subscription" },
        { status: 400 },
      );
    }

    const dnsVerified = await verifyPublicPushEndpointDns(parsed.data.endpoint);
    if (!dnsVerified) {
      return NextResponse.json(
        {
          error:
            "Push endpoint must resolve to a publicly routable HTTPS push service",
        },
        { status: 400 },
      );
    }

    const subJson = parsed.data as unknown as Prisma.InputJsonValue;

    await prisma.notificationPreference.upsert({
      where: { userId: user.id },
      update: {
        webPushEnabled: true,
        pushSubscription: subJson,
      },
      create: {
        userId: user.id,
        emailEnabled: true,
        webPushEnabled: true,
        minDiscount: 30,
        pushSubscription: subJson,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[API /notifications/push POST] Error:", err);
    return NextResponse.json(
      { error: "Failed to save push subscription" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.notificationPreference.updateMany({
      where: { userId: user.id },
      data: {
        webPushEnabled: false,
        pushSubscription: Prisma.JsonNull,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[API /notifications/push DELETE] Error:", err);
    return NextResponse.json(
      { error: "Failed to remove push subscription" },
      { status: 500 },
    );
  }
}
