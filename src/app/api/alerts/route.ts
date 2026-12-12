import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const alertSchema = z.object({
  dealId: z.string().min(1),
  targetPrice: z.number().positive().max(100000000),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const alerts = await prisma.priceAlert.findMany({
      where: { userId: user.id },
      include: {
        deal: {
          select: {
            id: true,
            slug: true,
            title: true,
            imageUrl: true,
            currentPrice: true,
            originalPrice: true,
            discount: true,
            store: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ alerts });
  } catch (err) {
    console.error("[API /alerts GET] Error:", err);
    return NextResponse.json(
      { error: "Failed to load alerts" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const rate = checkRateLimit(`alert_${user.id}`, 20, 60000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many alert updates. Please wait a minute." },
      { status: 429 },
    );
  }

  try {
    const body = await req.json();
    const parsed = alertSchema.safeParse({
      dealId: body?.dealId,
      targetPrice: Number(body?.targetPrice),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 },
      );
    }

    const deal = await prisma.deal.findUnique({
      where: { id: parsed.data.dealId },
      select: { id: true, currentPrice: true },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const alert = await prisma.priceAlert.upsert({
      where: {
        userId_dealId: {
          userId: user.id,
          dealId: parsed.data.dealId,
        },
      },
      update: {
        targetPrice: parsed.data.targetPrice,
        isActive: true,
        triggeredAt: null,
      },
      create: {
        userId: user.id,
        dealId: parsed.data.dealId,
        targetPrice: parsed.data.targetPrice,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, alert }, { status: 201 });
  } catch (err) {
    console.error("[API /alerts POST] Error:", err);
    return NextResponse.json(
      { error: "Failed to save alert" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const dealId = searchParams.get("dealId");

  if (!id && !dealId) {
    return NextResponse.json(
      { error: "Alert id or dealId required" },
      { status: 400 },
    );
  }

  try {
    await prisma.priceAlert.deleteMany({
      where: {
        userId: user.id,
        ...(id ? { id } : {}),
        ...(dealId ? { dealId } : {}),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[API /alerts DELETE] Error:", err);
    return NextResponse.json(
      { error: "Failed to delete alert" },
      { status: 500 },
    );
  }
}
