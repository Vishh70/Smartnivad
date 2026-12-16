"use client";

import Link from "next/link";
import {
  ProductCard,
  type DealCardProduct,
} from "@/components/sections/ProductCard";

type TaxonomyItem = { id: string; slug: string; name: string };

export interface DealFinderViewProps {
  q: string;
  category: string;
  subcategory: string;
  store: string;
  brand: string;
  low?: number;
  high?: number;
  minOff?: number;
  maxOff?: number;
  rating?: number;
  minReviews?: number;
  prime: boolean;
  availability: string;
  sort: string;
  page: number;
  invalid: boolean;
  resultOk: boolean;
  total: number;
  totalPages: number;
  deals: DealCardProduct[];
  parentCategories: TaxonomyItem[];
  subcategories: TaxonomyItem[];
  stores: TaxonomyItem[];
  brands: TaxonomyItem[];
  prevUrl: string | null;
  nextUrl: string | null;
}

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none";

export function DealFinderView({
  q,
  category,
  subcategory,
  store,
  brand,
  low,
  high,
  minOff,
  maxOff,
  rating,
  minReviews,
  prime,
  availability,
  sort,
  page,
  invalid,
  resultOk,
  total,
  totalPages,
  deals,
  parentCategories,
  subcategories,
  stores,
  brands,
  prevUrl,
  nextUrl,
}: DealFinderViewProps) {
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
          <span className="text-slate-700 font-semibold">Deal Finder</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
            SmartNivad Deal Finder
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">
            Filter every active published deal across stores, categories, price
            ranges, discount thresholds and ratings.
          </p>

          <form
            action="/deal-finder"
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className="sm:col-span-2 text-xs font-semibold text-slate-700">
              Search Keyword
              <input
                name="q"
                defaultValue={q}
                className={`${inputClass} mt-1`}
                placeholder="Product, brand, category or store..."
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Category
              <select
                name="category"
                defaultValue={category}
                className={`${inputClass} mt-1`}
              >
                <option value="">All Categories</option>
                {parentCategories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Subcategory
              <select
                name="subcategory"
                defaultValue={subcategory}
                className={`${inputClass} mt-1`}
              >
                <option value="">All Subcategories</option>
                {subcategories.map((sc) => (
                  <option key={sc.id} value={sc.slug}>
                    {sc.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Store
              <select
                name="store"
                defaultValue={store}
                className={`${inputClass} mt-1`}
              >
                <option value="">All Stores</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Brand
              <select
                name="brand"
                defaultValue={brand}
                className={`${inputClass} mt-1`}
              >
                <option value="">All Brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Min Price (₹)
              <input
                type="number"
                name="minPrice"
                min="0"
                step="1"
                max="100000000"
                defaultValue={low ?? ""}
                placeholder="0"
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Max Price (₹)
              <input
                type="number"
                name="maxPrice"
                min="0"
                step="1"
                max="100000000"
                defaultValue={high ?? ""}
                placeholder="Any"
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Min Discount (%)
              <input
                type="number"
                name="minDiscount"
                min="0"
                max="100"
                defaultValue={minOff ?? ""}
                placeholder="0"
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Max Discount (%)
              <input
                type="number"
                name="maxDiscount"
                min="0"
                max="100"
                defaultValue={maxOff ?? ""}
                placeholder="100"
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Customer Rating
              <select
                name="rating"
                defaultValue={rating ?? ""}
                className={`${inputClass} mt-1`}
              >
                <option value="">Any rating</option>
                {[3, 4, 4.5, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}+ stars
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Minimum Reviews
              <select
                name="minReviews"
                defaultValue={minReviews ?? ""}
                className={`${inputClass} mt-1`}
              >
                <option value="">Any reviews</option>
                <option value="10">10+ reviews</option>
                <option value="50">50+ reviews</option>
                <option value="100">100+ reviews</option>
                <option value="500">500+ reviews</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Availability
              <select
                name="availability"
                defaultValue={availability}
                className={`${inputClass} mt-1`}
              >
                <option value="in-stock">In Stock Only</option>
                <option value="all">Include Out of Stock</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Sort By
              <select
                name="sort"
                defaultValue={sort}
                className={`${inputClass} mt-1`}
              >
                <option value="latest">Latest Deals</option>
                <option value="popular">Popularity (Most Clicked)</option>
                <option value="discount">Highest Discount</option>
                <option value="price-low">Lowest Price</option>
                <option value="price-high">Highest Price</option>
                <option value="rating">Customer Rating</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 self-end py-2">
              <input
                type="checkbox"
                name="prime"
                value="true"
                defaultChecked={prime}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Prime Eligible Only
            </label>

            <div className="flex gap-2.5 items-end">
              <button
                type="submit"
                className="bg-[#0f2942] hover:bg-[#173b5e] rounded-md px-4 py-2 text-sm text-white font-bold flex-1 transition-colors"
              >
                Find Deals
              </button>
              <Link
                href="/deal-finder"
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </Link>
            </div>
          </form>
        </div>

        {/* Results Header */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Search Results</h2>
          <span className="text-xs sm:text-sm text-slate-600 font-medium">
            {total.toLocaleString("en-IN")} matching deal
            {total !== 1 ? "s" : ""}
          </span>
        </div>

        {invalid ? (
          <p
            role="alert"
            className="bg-white p-5 rounded-lg border border-red-200 text-red-700 text-sm"
          >
            Minimum filter values must not exceed maximum values.
          </p>
        ) : !resultOk ? (
          <p
            role="alert"
            className="bg-white p-5 rounded-lg border border-amber-200 text-amber-800 text-sm"
          >
            The catalog is temporarily unavailable. Please try again shortly.
          </p>
        ) : deals.length === 0 ? (
          <div className="bg-white p-10 rounded-lg border border-slate-200 text-center">
            <p className="text-slate-700 font-semibold mb-2">
              No deals match your current filters.
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Try broadening your price/discount range or resetting all filters.
            </p>
            <Link
              href="/deal-finder"
              className="inline-block rounded-md bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {deals.map((d) => (
              <ProductCard key={d.id} product={d} />
            ))}
          </div>
        )}

        {resultOk && total > 0 && (
          <nav
            aria-label="Result pages"
            className="flex justify-center items-center gap-4 mt-6 text-sm"
          >
            {prevUrl && (
              <Link
                className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-blue-700 font-bold hover:bg-slate-50"
                href={prevUrl}
              >
                ← Previous
              </Link>
            )}
            <span className="text-slate-600 font-medium">
              Page {page} of {totalPages}
            </span>
            {nextUrl && (
              <Link
                className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-blue-700 font-bold hover:bg-slate-50"
                href={nextUrl}
              >
                Next →
              </Link>
            )}
          </nav>
        )}

        <p className="mt-6 text-xs text-slate-600">
          Prices and availability may change at the retailer. Verify the final
          offer before checkout.
        </p>
      </div>
    </div>
  );
}
