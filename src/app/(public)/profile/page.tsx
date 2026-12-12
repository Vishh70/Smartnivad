import Link from "next/link";
import { redirect } from "next/navigation";
import { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/sections/ProductCard";
import { ProfileClientControls } from "@/components/sections/ProfileClientControls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile, Saved Deals & Alerts | SmartNivad",
  description:
    "Manage your saved deals, target price alerts, and notification preferences.",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user?.id) {
    redirect("/login");
  }

  const [wishlistedItems, priceAlerts, notifPref] = await Promise.all([
    prisma.wishlistItem
      .findMany({
        where: { userId: user.id },
        include: {
          deal: { include: { store: true, brand: true, category: true } },
        },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    prisma.priceAlert
      .findMany({
        where: { userId: user.id },
        include: {
          deal: {
            select: {
              id: true,
              slug: true,
              title: true,
              currentPrice: true,
              store: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    prisma.notificationPreference
      .findUnique({
        where: { userId: user.id },
      })
      .catch(() => null),
  ]);

  const savedDeals = wishlistedItems.map((item) => item.deal);

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {user.name || "Member Profile"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">{user.email}</p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            View Dashboard →
          </Link>
        </div>

        <ProfileClientControls
          initialAlerts={priceAlerts.map((a) => ({
            id: a.id,
            targetPrice: a.targetPrice,
            isActive: a.isActive,
            triggeredAt: a.triggeredAt ? a.triggeredAt.toISOString() : null,
            deal: a.deal,
          }))}
          initialPref={{
            emailEnabled: notifPref?.emailEnabled ?? true,
            webPushEnabled: notifPref?.webPushEnabled ?? false,
            whatsappPhone: notifPref?.whatsappPhone ?? "",
            whatsappOptIn: notifPref?.whatsappOptIn ?? false,
            telegramOptIn: notifPref?.telegramOptIn ?? false,
            minDiscount: notifPref?.minDiscount ?? 30,
          }}
        />

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              Saved Deals ({savedDeals.length})
            </h2>
            <Link
              href="/wishlist"
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              Open Wishlist →
            </Link>
          </div>

          {savedDeals.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <p className="text-sm text-slate-600 mb-3">
                No deals saved to your account yet.
              </p>
              <Link
                href="/deals"
                className="inline-block rounded-md bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
              >
                Explore Deals
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {savedDeals.map((deal) => (
                <ProductCard key={deal.id} product={deal} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
