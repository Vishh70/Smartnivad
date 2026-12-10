import Link from "next/link";
import {
  getCategoriesWithHierarchy,
  getStores,
  getBrands,
  queryDeals,
} from "@/lib/data";
import { ProductCard } from "@/components/sections/ProductCard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Deal Finder — Filter Deals by Discount, Price & Store | SmartNivad",
  description:
    "Search all eligible published deals across SmartNivad by keyword, category, subcategory, store, brand, price, discount, rating and popularity.",
  alternates: { canonical: "/deal-finder" },
};

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");
const num = (value: string, cap: number) =>
  value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0
    ? Math.min(Number(value), cap)
    : undefined;

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none";

export default async function DealFinderPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 150);
  const category = one(params.category);
  const subcategory = one(params.subcategory);
  const store = one(params.store);
  const brand = one(params.brand);
  const low = num(one(params.minPrice), 100000000);
  const high = num(one(params.maxPrice), 100000000);
  const minOff = num(one(params.minDiscount), 100);
  const maxOff = num(one(params.maxDiscount), 100);
  const rating = num(one(params.rating), 5);
  const minReviews = num(one(params.minReviews), 1000000);
  const prime = one(params.prime) === "true" || one(params.prime) === "1";
  const availability = one(params.availability) === "all" ? "all" : "in-stock";
  const sortRaw = one(params.sort) || "latest";
  const sort =
    sortRaw === "discount" ||
    sortRaw === "price-low" ||
    sortRaw === "price-high" ||
    sortRaw === "rating" ||
    sortRaw === "popular"
      ? sortRaw
      : "latest";
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(num(one(params.page), 10000) ?? 1)),
  );

  const invalid =
    (low !== undefined && high !== undefined && low > high) ||
    (minOff !== undefined && maxOff !== undefined && minOff > maxOff);

  const [allCategories, stores, brands] = await Promise.all([
    getCategoriesWithHierarchy(),
    getStores(),
    getBrands(),
  ]);

  const parentCategories = allCategories.filter((c) => !c.parentId);
  const subcategories = allCategories.filter((c) => !!c.parentId);

  const result = invalid
    ? null
    : await queryDeals({
        q,
        category,
        subcategory,
        store,
        brand,
        minPrice: low,
        maxPrice: high,
        minDiscount: minOff,
        maxDiscount: maxOff,
        rating,
        minReviews,
        isPrime: prime,
        availability,
        sort,
        page,
        pageSize: 24,
      });

  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 1;
  const deals = result?.items ?? [];

  const pageUrl = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (k !== "page" && typeof v === "string" && v) next.set(k, v);
    }
    next.set("page", String(p));
    return "/deal-finder?" + next.toString();
  };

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
        ) : !result || !result.ok ? (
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

        {result && result.ok && total > 0 && (
          <nav
            aria-label="Result pages"
            className="flex justify-center items-center gap-4 mt-6 text-sm"
          >
            {page > 1 && (
              <Link
                className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-blue-700 font-bold hover:bg-slate-50"
                href={pageUrl(page - 1)}
              >
                ← Previous
              </Link>
            )}
            <span className="text-slate-600 font-medium">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <Link
                className="rounded border border-slate-300 bg-white px-3.5 py-1.5 text-blue-700 font-bold hover:bg-slate-50"
                href={pageUrl(page + 1)}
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
