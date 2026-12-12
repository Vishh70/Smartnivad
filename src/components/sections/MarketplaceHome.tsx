import {
  getDeals,
  getCouponsPreview,
  getCategories,
  getStores,
  getSaleEvents,
} from "@/lib/data";
import { MarketplaceHomeClient } from "@/components/sections/MarketplaceHomeClient";

function formatEventDate(value: Date | string): string {
  return new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
  });
}

export async function MarketplaceHome() {
  const [deals, coupons, categories, stores, saleEvents] = await Promise.all([
    getDeals(48),
    getCouponsPreview(),
    getCategories(),
    getStores(),
    getSaleEvents(6),
  ]);

  const now = Date.now();
  const active = deals.filter(
    (d) => d.inStock && (!d.expiresAt || d.expiresAt.getTime() > now),
  );
  const featuredDeals = active.filter((d) => d.isFeatured).slice(0, 4);
  const activeCoupons = coupons.filter(
    (c) => !c.expiresAt || c.expiresAt.getTime() > now,
  );
  const topCategories = categories.filter((c) => !c.parentId).slice(0, 12);

  return (
    <MarketplaceHomeClient
      active={active}
      featuredDeals={featuredDeals}
      activeCoupons={activeCoupons.map((c) => ({
        id: c.id,
        discountText: c.discountText,
        title: c.title,
        code: c.code,
        store: c.store ? { name: c.store.name } : null,
      }))}
      categories={categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
      }))}
      topCategories={topCategories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
      }))}
      stores={stores.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
      }))}
      saleEvents={saleEvents.map((ev) => ({
        id: ev.id,
        slug: ev.slug,
        title: ev.title,
        startDateLabel: formatEventDate(ev.startDate),
        endDateLabel: formatEventDate(ev.endDate),
        store: ev.store ? { name: ev.store.name } : null,
      }))}
    />
  );
}
