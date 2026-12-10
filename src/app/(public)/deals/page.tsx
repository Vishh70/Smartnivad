import Link from "next/link";
import { getCategories, getStores, getBrands, queryDeals } from "@/lib/data";
import { ProductCard } from "@/components/sections/ProductCard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "All Deals — Live, Hot & Flash Shopping Offers | SmartNivad",
  description:
    "Browse verified deals across categories and stores with real-time sorting and pagination.",
  alternates: { canonical: "/deals" },
};

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 150);
  const typeParam = one(params.type).toUpperCase();
  const dealType =
    typeParam === "LIVE" || typeParam === "HOT" || typeParam === "FLASH"
      ? typeParam
      : "";
  const category = one(params.category);
  const store = one(params.store);
  const brand = one(params.brand);
  const sortRaw = one(params.sort) || "latest";
  const sort =
    sortRaw === "discount" ||
    sortRaw === "price-low" ||
    sortRaw === "price-high" ||
    sortRaw === "rating" ||
    sortRaw === "popular"
      ? sortRaw
      : "latest";
  const page = Math.max(1, Number(one(params.page)) || 1);

  const [categories, stores, brands, result] = await Promise.all([
    getCategories(),
    getStores(),
    getBrands(),
    queryDeals({
      q,
      dealType,
      category,
      store,
      brand,
      sort,
      page,
      pageSize: 24,
    }),
  ]);

  const buildUrl = (overrides: Record<string, string>) => {
    const sp = new URLSearchParams();
    const merged: Record<string, string> = {
      q,
      type: dealType,
      category,
      store,
      brand,
      sort,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v) sp.set(k, v);
    }
    const qs = sp.toString();
    return qs ? `/deals?${qs}` : "/deals";
  };

  const tabItems = [
    { key: "", label: "All Deals" },
    { key: "LIVE", label: "Live Deals" },
    { key: "HOT", label: "Hot Deals" },
    { key: "FLASH", label: "Flash Deals" },
  ];

  const pageTitle =
    dealType === "HOT"
      ? "Hot Deals"
      : dealType === "LIVE"
        ? "Live Deals"
        : dealType === "FLASH"
          ? "Flash Deals"
          : "All Deals";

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
              <p className="text-xs sm:text-sm text-slate-500">
                {result.total.toLocaleString("en-IN")} active deal
                {result.total !== 1 ? "s" : ""} across SmartNivad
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
            {tabItems.map((t) => (
              <Link
                key={t.key || "all"}
                href={buildUrl({ type: t.key, page: "1" })}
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

        {result.items.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {result.items.map((deal) => (
                <ProductCard key={deal.id} product={deal} />
              ))}
            </div>

            {result.totalPages > 1 && (
              <nav
                aria-label="Deals pagination"
                className="flex justify-center items-center gap-4 mt-6 text-sm"
              >
                {result.page > 1 && (
                  <Link
                    href={buildUrl({ page: String(result.page - 1) })}
                    className="rounded border border-slate-300 bg-white px-3.5 py-1.5 font-bold text-blue-700"
                  >
                    ← Previous
                  </Link>
                )}
                <span className="text-slate-600 font-medium">
                  Page {result.page} of {result.totalPages}
                </span>
                {result.page < result.totalPages && (
                  <Link
                    href={buildUrl({ page: String(result.page + 1) })}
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
