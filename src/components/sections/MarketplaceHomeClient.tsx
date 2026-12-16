"use client";

import Link from "next/link";
import { DealsMagnetFeed } from "@/components/sections/DealsMagnetFeed";
import {
  ProductCard,
  type DealCardProduct,
} from "@/components/sections/ProductCard";
import { useLiveDealsSync } from "@/hooks/useLiveDealsSync";

type HomeFeedDeal = DealCardProduct & {
  category?: { name: string; slug: string } | null;
  store?: { name: string; slug: string } | null;
  brand?: { name: string; slug: string } | null;
};

type CategoryItem = { id: string; slug: string; name: string };
type StoreItem = { id: string; slug: string; name: string };
type CouponPreviewItem = {
  id: string;
  discountText: string | null;
  title: string;
  code: string | null;
  store?: { name: string } | null;
};
type SaleEventPreviewItem = {
  id: string;
  slug: string;
  title: string;
  startDateLabel: string;
  endDateLabel: string;
  store?: { name: string } | null;
};

export interface MarketplaceHomeClientProps {
  active: HomeFeedDeal[];
  featuredDeals: HomeFeedDeal[];
  activeCoupons: CouponPreviewItem[];
  categories: CategoryItem[];
  topCategories: CategoryItem[];
  stores: StoreItem[];
  saleEvents: SaleEventPreviewItem[];
}

export function MarketplaceHomeClient({
  active,
  featuredDeals,
  activeCoupons,
  categories,
  topCategories,
  stores,
  saleEvents,
}: MarketplaceHomeClientProps) {
  const combinedDeals = [
    ...active,
    ...featuredDeals.filter((f) => !active.some((a) => a.id === f.id)),
  ];
  const { syncedDeals } = useLiveDealsSync(combinedDeals);
  const syncedById = new Map(syncedDeals.map((d) => [d.id, d]));
  const syncedActive = active.map((d) => syncedById.get(d.id) || d);
  const syncedFeatured = featuredDeals.map((d) => syncedById.get(d.id) || d);

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-900">
      {/* Compact Community & Discovery Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900">
              Latest Online Shopping Deals, Offers &amp; Verified Coupons
            </h1>
            <span className="hidden md:inline text-slate-400">·</span>
            <span className="hidden md:inline text-slate-500">
              Track price drops &amp; discover discounts across Indian stores
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://t.me/SmartNivad"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded bg-sky-50 text-sky-700 border border-sky-200 font-semibold hover:bg-sky-100"
            >
              Join Telegram
            </a>
            <Link
              href="/deal-finder"
              className="px-3 py-1 rounded bg-[#ffcc24] text-slate-900 font-bold hover:bg-[#f2bd0c]"
            >
              Deal Finder →
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-3 sm:px-5 py-5 space-y-6">
        {/* Quick Category Chips Bar */}
        {topCategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider shrink-0">
              Categories:
            </span>
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="shrink-0 px-3 py-1.5 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-700 transition-colors"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/category"
              className="shrink-0 px-3 py-1.5 rounded-md bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700"
            >
              All Categories →
            </Link>
          </div>
        )}

        {/* Primary Tabbed Deals Feed */}
        <DealsMagnetFeed
          deals={syncedActive}
          categories={categories}
          stores={stores}
        />

        {/* Embedded Quick Deal Finder Widget */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Deal Finder — Find Hidden Discounts
              </h2>
              <p className="text-xs text-slate-500">
                Search the full catalog by keyword, category, store, price range
                and minimum discount.
              </p>
            </div>
            <Link
              href="/deal-finder"
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              Open Full Filters →
            </Link>
          </div>
          <form
            action="/deal-finder"
            method="get"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5"
          >
            <input
              name="q"
              type="text"
              placeholder="Search products, brands..."
              aria-label="Deal Finder Keyword"
              className="lg:col-span-2 rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <select
              name="category"
              aria-label="Deal Finder Category"
              className="rounded-md border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="">All Categories</option>
              {topCategories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              name="store"
              aria-label="Deal Finder Store"
              className="rounded-md border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="">All Stores</option>
              {stores.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              name="minDiscount"
              aria-label="Minimum Discount"
              className="rounded-md border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="">Any Discount</option>
              <option value="20">20%+ Off</option>
              <option value="40">40%+ Off</option>
              <option value="60">60%+ Off</option>
              <option value="75">75%+ Off</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white font-bold text-sm px-4 py-2 transition-colors"
            >
              Find Deals
            </button>
          </form>
        </section>

        {/* Popular Stores Strip */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Popular Stores
            </h2>
            <Link
              href="/store"
              className="text-xs sm:text-sm text-blue-700 font-semibold hover:underline"
            >
              View All Stores →
            </Link>
          </div>
          {stores.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {stores.slice(0, 9).map((st) => (
                <Link
                  key={st.id}
                  href={`/store/${st.slug}`}
                  className="flex flex-col items-center justify-center text-center p-3 rounded-lg border border-slate-200 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/40 transition-colors"
                >
                  <span className="text-xs font-bold text-slate-900 truncate w-full">
                    {st.name}
                  </span>
                  <span className="text-[11px] text-blue-700 mt-1">
                    Offers →
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Stores will appear here once configured.
            </p>
          )}
        </section>

        {/* Featured Deals (if available) */}
        {syncedFeatured.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Featured Picks
              </h2>
              <Link
                href="/deals"
                className="text-xs sm:text-sm text-blue-700 font-semibold hover:underline"
              >
                All Deals →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {syncedFeatured.map((deal) => (
                <ProductCard key={deal.id} product={deal} />
              ))}
            </div>
          </section>
        )}

        {/* Coupons & Upcoming Sales Grid */}
        <section className="grid lg:grid-cols-[1fr_320px] gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Top Verified Coupons
              </h2>
              <Link
                href="/coupons"
                className="text-xs sm:text-sm text-blue-700 font-semibold hover:underline"
              >
                View All →
              </Link>
            </div>
            {activeCoupons.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {activeCoupons.slice(0, 6).map((coupon) => (
                  <div
                    key={coupon.id}
                    className="border border-dashed border-slate-300 rounded-lg p-3.5 flex flex-col justify-between bg-slate-50/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-bold uppercase text-emerald-700">
                          {coupon.discountText}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {coupon.store?.name}
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm text-slate-900 line-clamp-2 mb-3">
                        {coupon.title}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {coupon.code && (
                        <span className="font-mono text-xs font-bold px-2 py-1 bg-white border border-slate-200 rounded">
                          {coupon.code}
                        </span>
                      )}
                      <Link
                        href="/coupons"
                        className="ml-auto inline-flex rounded bg-[#0f2942] hover:bg-[#173b5e] text-white px-3 py-1.5 text-xs font-bold"
                      >
                        Show Coupon
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Coupons will appear here when published.
              </p>
            )}
          </div>

          <aside className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 h-fit space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="font-bold text-base text-slate-900">
                Upcoming &amp; Live Sales
              </h2>
              <Link
                href="/sales"
                className="text-xs font-semibold text-blue-700"
              >
                All Sales →
              </Link>
            </div>
            {saleEvents.length > 0 ? (
              <div className="space-y-2.5">
                {saleEvents.slice(0, 4).map((ev) => (
                  <Link
                    key={ev.id}
                    href={`/sales/${ev.slug}`}
                    className="block p-3 rounded-lg border border-slate-200 hover:border-blue-500 transition-colors"
                  >
                    <div className="text-xs font-bold text-blue-700">
                      {ev.store?.name || "Multi-Store Event"}
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {ev.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {ev.startDateLabel} – {ev.endDateLabel}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Upcoming festive and bank sales will appear here.
              </p>
            )}
          </aside>
        </section>

        <p className="text-xs text-slate-600">
          Prices and availability may change at the retailer. Always verify the
          final offer before purchasing.
        </p>
      </div>
    </div>
  );
}
