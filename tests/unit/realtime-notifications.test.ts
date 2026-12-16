import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getAdminRealtimeChannel,
  getUserRealtimeChannel,
} from "@/lib/realtime";

const mockFindManyNotif = vi.fn();
const mockCreateNotif = vi.fn();
const mockFindManyPref = vi.fn();
const mockUpdateManyPref = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notification: {
      findMany: (...args: unknown[]) => mockFindManyNotif(...args),
      create: (...args: unknown[]) => mockCreateNotif(...args),
    },
    notificationPreference: {
      findMany: (...args: unknown[]) => mockFindManyPref(...args),
      updateMany: (...args: unknown[]) => mockUpdateManyPref(...args),
    },
  },
}));

const mockSendNotification = vi.fn();
vi.mock("web-push", () => ({
  setVapidDetails: vi.fn(),
  sendNotification: (...args: unknown[]) => mockSendNotification(...args),
}));

describe("Phase 2: Realtime & Notifications", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXTAUTH_SECRET = "test-secret-for-unit-tests";
  });

  it("derives opaque HMAC user channels without leaking raw user IDs", () => {
    const ch1 = getUserRealtimeChannel("user_secret_123");
    const ch2 = getUserRealtimeChannel("user_secret_123");
    const chOther = getUserRealtimeChannel("user_secret_456");
    const adminCh = getAdminRealtimeChannel();

    expect(ch1).toBe(ch2);
    expect(ch1).not.toBe(chOther);
    expect(ch1).not.toContain("user_secret_123");
    expect(ch1.startsWith("user_notif_")).toBe(true);
    expect(adminCh.startsWith("admin_ops_")).toBe(true);
    expect(adminCh).not.toBe(ch1);
  });

  it("deduplicates notifications within the recent window", async () => {
    mockFindManyNotif.mockResolvedValue([
      {
        userId: "u1",
        title: "Price Drop: Laptop",
        link: "/product/laptop",
      },
    ]);
    mockCreateNotif.mockImplementation(
      ({ data }: { data: { userId: string; title: string } }) =>
        Promise.resolve({
          id: `notif_${data.userId}`,
          ...data,
          createdAt: new Date("2026-12-16T12:00:00Z"),
        }),
    );
    mockFindManyPref.mockResolvedValue([]);

    const { dispatchUserNotifications } = await import("@/lib/notifications");
    const res = await dispatchUserNotifications([
      {
        userId: "u1",
        title: "Price Drop: Laptop",
        message: "Already sent recently",
        link: "/product/laptop",
      },
      {
        userId: "u2",
        title: "Price Drop: Laptop",
        message: "New alert for u2",
        link: "/product/laptop",
      },
      {
        userId: "u2",
        title: "Price Drop: Laptop",
        message: "Duplicate in same batch",
        link: "/product/laptop",
      },
    ]);

    expect(res.created).toBe(1);
    expect(res.deduplicated).toBe(2);
    expect(mockCreateNotif).toHaveBeenCalledTimes(1);
  });

  it("cleans up expired 410 Web Push subscriptions automatically", async () => {
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "test-public-key";
    process.env.VAPID_PRIVATE_KEY = "test-private-key";

    mockFindManyPref.mockResolvedValue([
      {
        id: "pref_expired",
        userId: "u1",
        pushSubscription: {
          endpoint: "https://push.example.com/sub/expired",
          keys: { p256dh: "p256dhkey", auth: "authkey" },
        },
      },
      {
        id: "pref_ok",
        userId: "u2",
        pushSubscription: {
          endpoint: "https://push.example.com/sub/ok",
          keys: { p256dh: "p256dhkey", auth: "authkey" },
        },
      },
    ]);

    mockSendNotification
      .mockRejectedValueOnce({ statusCode: 410 })
      .mockResolvedValueOnce({ statusCode: 201 });
    mockUpdateManyPref.mockResolvedValue({ count: 1 });

    const { sendWebPushToUsers } = await import("@/lib/push");
    const res = await sendWebPushToUsers(["u1", "u2"], {
      title: "Test Alert",
      body: "Price dropped!",
      url: "/product/test",
    });

    expect(res.sent).toBe(1);
    expect(res.cleaned).toBe(1);
    expect(mockUpdateManyPref).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ["pref_expired"] } },
      }),
    );
  });
});
