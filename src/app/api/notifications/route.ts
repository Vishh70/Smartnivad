import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserRealtimeChannel, publishRealtimeEvent } from "@/lib/realtime";

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  try {
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.notification.count({
        where: { userId: user.id, read: false },
      }),
    ]);

    return NextResponse.json({ notifications, unreadCount });
  } catch (err) {
    console.error("[API /notifications GET] Error:", err);
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { id?: string };
    await prisma.notification.updateMany({
      where: {
        userId: user.id,
        ...(body.id ? { id: body.id } : {}),
      },
      data: { read: true },
    });

    void publishRealtimeEvent(
      getUserRealtimeChannel(user.id),
      "notifications_read",
      { id: body.id || "all" },
      `user:${user.id}`,
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[API /notifications PATCH] Error:", err);
    return NextResponse.json(
      { error: "Failed to update notifications" },
      { status: 500 },
    );
  }
}
