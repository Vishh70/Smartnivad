"use client";

import Link from "next/link";
import {
  ProductCard,
  type DealCardProduct,
} from "@/components/sections/ProductCard";
import { useLiveDealsSync } from "@/hooks/useLiveDealsSync";

type TaxonomyItem = { id: string; slug: string; name: string };

export interface DealsPageViewProps {
  q: string;
  dealType: string;
  category: string;
  store: string;
  brand: string;
  sort: string;
  pageTitle: string;
  total: number;
  page: number;
  totalPages: number;
  items: DealCardProduct[];
  categories: TaxonomyItem[];
  stores: TaxonomyItem[];
  brands: TaxonomyItem[];
  tabLinks: Array<{ key: string; label: string; href: string }>;
  prevUrl: string | null;
  nextUrl: string | null;
}

export function DealsPageView({
  q,
  dealType,
  category,
  store,
  brand,
  sort,
  pageTitle,
  total,
  page,
  totalPages,
  items,
  categories,
  stores,
  brands,
  tabLinks,
  prevUrl,
  nextUrl,
}: DealsPageViewProps) {
  const { syncedDeals, isLiveConnected } = useLiveDealsSync(items);

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto">
        <nav
          aria-label="Breadcrumb"
          className="flex gap-2 text-xs text-slate-600 mb-3"
        >
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-700">{pageTitle}</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {pageTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                <span>
                  {total.toLocaleString("en-IN")} active deal
                  {total !== 1 ? "s" : ""} across SmartNivad
                </span>
                {isLiveConnected && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                )}
              </p>
            </div>
            <Link
              href="/deal-finder"
              className="rounded-md bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900 px-4 py-2 text-xs sm:text-sm font-bold"
            >
              Advanced Deal Finder →
            </Link>
          </div>

          {/* Type Tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            {tabLinks.map((t) => (
              <Link
                key={t.key || "all"}
                href={t.href}
                className={`px-3.5 py-1.5 rounded-md border text-xs sm:text-sm font-semibold ${
                  dealType === t.key
                    ? "bg-[#0f2942] text-white border-[#0f2942]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>

          {/* Filter Form */}
          <form
            action="/deals"
            method="get"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5"
          >
            {dealType && <input type="hidden" name="type" value={dealType} />}
            <input
              name="q"
              defaultValue={q}
              placeholder="Search keyword..."
              aria-label="Search deals"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <select
              name="category"
              defaultValue={category}
              aria-label="Filter by category"
              className="rounded-md border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              name="store"
              defaultValue={store}
              aria-label="Filter by store"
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
              name="brand"
              defaultValue={brand}
              aria-label="Filter by brand"
              className="rounded-md border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              name="sort"
              defaultValue={sort}
              aria-label="Sort deals"
              className="rounded-md border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              <option value="latest">Latest First</option>
              <option value="popular">Most Popular</option>
              <option value="discount">Highest Discount</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white text-sm font-bold px-3 py-2"
              >
                Apply
              </button>
              <Link
                href="/deals"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </Link>
            </div>
          </form>
        </div>

        {syncedDeals.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {syncedDeals.map((deal) => (
                <ProductCard key={deal.id} product={deal} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Deals pagination"
                className="flex justify-center items-center gap-4 mt-6 text-sm"
              >
                {prevUrl && (
                  <Link
                    href={prevUrl}
                    className="rounded border border-slate-300 bg-white px-3.5 py-1.5 font-bold text-blue-700"
                  >
                    ← Previous
                  </Link>
                )}
                <span className="text-slate-600 font-medium">
                  Page {page} of {totalPages}
                </span>
                {nextUrl && (
                  <Link
                    href={nextUrl}
                    className="rounded border border-slate-300 bg-white px-3.5 py-1.5 font-bold text-blue-700"
                  >
                    Next →
                  </Link>
                )}
              </nav>
            )}
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              No deals found
            </h2>
            <p className="text-sm text-slate-500 mb-4">
              Try adjusting your filters or checking back soon for fresh deals.
            </p>
            <Link
              href="/deals"
              className="inline-block rounded-md bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
            >
              Clear All Filters
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
