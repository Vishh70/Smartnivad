import { prisma } from "@/lib/prisma";
import {
  getAdminRealtimeChannel,
  getUserRealtimeChannel,
  publishRealtimeEvent,
} from "@/lib/realtime";
import { sendWebPushToUsers } from "@/lib/push";

export interface NotificationDispatchItem {
  userId: string;
  title: string;
  message: string;
  link?: string | null;
}

const DEDUPE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Inserts deduplicated user notifications, broadcasts realtime wakeups,
 * and triggers Web Push notifications for opted-in users.
 */
export async function dispatchUserNotifications(
  items: NotificationDispatchItem[],
): Promise<{ created: number; deduplicated: number }> {
  if (items.length === 0) return { created: 0, deduplicated: 0 };

  const cutoff = new Date(Date.now() - DEDUPE_WINDOW_MS);
  const userIds = Array.from(new Set(items.map((i) => i.userId)));

  const recentNotifications = await prisma.notification.findMany({
    where: {
      userId: { in: userIds },
      createdAt: { gte: cutoff },
    },
    select: {
      userId: true,
      title: true,
      link: true,
    },
  });

  const existingKeys = new Set(
    recentNotifications.map((n) => `${n.userId}::${n.title}::${n.link ?? ""}`),
  );

  const uniqueToCreate: NotificationDispatchItem[] = [];
  for (const item of items) {
    const key = `${item.userId}::${item.title}::${item.link ?? ""}`;
    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      uniqueToCreate.push(item);
    }
  }

  const deduplicated = items.length - uniqueToCreate.length;
  if (uniqueToCreate.length === 0) {
    return { created: 0, deduplicated };
  }

  const createdRecords = await Promise.all(
    uniqueToCreate.map((item) =>
      prisma.notification.create({
        data: {
          userId: item.userId,
          title: item.title,
          message: item.message,
          link: item.link ?? null,
        },
      }),
    ),
  );

  // Fan out realtime wakeups (never expose sensitive text on public Broadcast)
  await Promise.all([
    ...createdRecords.map((notif) =>
      publishRealtimeEvent(
        getUserRealtimeChannel(notif.userId),
        "new_notification",
        {
          id: notif.id,
          createdAt: notif.createdAt.toISOString(),
        },
        `user:${notif.userId}`,
      ),
    ),
    publishRealtimeEvent(
      getAdminRealtimeChannel(),
      "notifications_dispatched",
      { count: createdRecords.length },
      "admin:ops",
    ),
  ]);

  // Send Web Push per distinct message payload
  const groupedByPayload = new Map<
    string,
    { title: string; body: string; url: string; userIds: string[] }
  >();
  for (const item of uniqueToCreate) {
    const key = `${item.title}::${item.link ?? ""}`;
    const existing = groupedByPayload.get(key);
    if (existing) {
      existing.userIds.push(item.userId);
    } else {
      groupedByPayload.set(key, {
        title: item.title,
        body: item.message,
        url: item.link || "/profile",
        userIds: [item.userId],
      });
    }
  }

  await Promise.all(
    Array.from(groupedByPayload.values()).map((group) =>
      sendWebPushToUsers(group.userIds, {
        title: group.title,
        body: group.body,
        url: group.url,
        tag: `smartnivad-${group.url}`,
      }).catch((err) => {
        console.warn("[Notifications] Web Push dispatch error:", err);
      }),
    ),
  );

  return { created: createdRecords.length, deduplicated };
}
