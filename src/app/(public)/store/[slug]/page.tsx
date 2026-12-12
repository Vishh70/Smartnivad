import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ProductCard } from "@/components/sections/ProductCard";
import { CouponCopyButton } from "@/components/ui/CouponCopyButton";
import { getStores, getCategories, getCoupons, queryDeals } from "@/lib/data";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const stores = await getStores();
  const store = stores.find((s) => s.slug === slug);
  if (!store) return { title: "Store Not Found" };
  return {
    title:
      store.seoTitle || `${store.name} Deals, Offers & Coupons | SmartNivad`,
    description:
      store.seoDesc ||
      store.description ||
      `Find verified deals and active coupon codes for ${store.name}.`,
    alternates: { canonical: `/store/${store.slug}` },
  };
}

export default async function StorePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Params>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const [stores, categories, allCoupons] = await Promise.all([
    getStores(),
    getCategories(),
    getCoupons(100),
  ]);

  const store = stores.find((s) => s.slug === slug);
  if (!store) notFound();

  const category = one(sp.category);
  const sortRaw = one(sp.sort) || "latest";
  const sort =
    sortRaw === "discount" ||
    sortRaw === "price-low" ||
    sortRaw === "price-high" ||
    sortRaw === "rating" ||
    sortRaw === "popular"
      ? sortRaw
      : "latest";
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const result = await queryDeals({
    store: store.slug,
    category,
    sort,
    page,
    pageSize: 24,
  });

  const coupons = allCoupons.filter(
    (c) =>
      c.storeId === store.id &&
      (!c.expiresAt || new Date(c.expiresAt).getTime() > Date.now()),
  );

  const buildUrl = (overrides: Record<string, string>) => {
    const q = new URLSearchParams();
    const merged = { category, sort, ...overrides };
    for (const [k, v] of Object.entries(merged)) {
      if (v) q.set(k, v);
    }
    const qs = q.toString();
    return qs ? `/store/${store.slug}?${qs}` : `/store/${store.slug}`;
  };

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto">
        <nav
          aria-label="Breadcrumb"
          className="flex gap-2 text-xs text-slate-500 mb-3"
        >
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <Link href="/store" className="hover:text-blue-700">
            Stores
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-700">{store.name}</span>
        </nav>

        {/* Store Header */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
              {store.name} Deals &amp; Offers
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mb-3 max-w-2xl">
              {store.description ||
                `Browse active price drops and coupon codes for ${store.name}.`}
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                {result.total} Active Deals
              </span>
              <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                {coupons.length} Verified Coupons
              </span>
            </div>
          </div>

          {store.website && (
            <a
              href={store.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white px-4 py-2.5 text-xs sm:text-sm font-bold shrink-0"
            >
              Visit {store.name} <ExternalLink size={15} />
            </a>
          )}
        </div>

        {/* Store Coupons */}
        {coupons.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 mb-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {store.name} Coupons &amp; Promo Codes
              </h2>
              <Link
                href="/coupons"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                All Coupons →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {coupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="border border-dashed border-slate-300 rounded-lg p-3.5 bg-slate-50 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        {coupon.discountText}
                      </span>
                      {coupon.isVerified && (
                        <span className="text-[11px] font-semibold text-blue-700">
                          ✓ Verified
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                      {coupon.title}
                    </h3>
                    {coupon.terms && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {coupon.terms}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {coupon.code && (
                      <>
                        <span className="flex-1 font-mono text-xs font-bold bg-white border border-slate-300 rounded px-3 py-2 text-center">
                          {coupon.code}
                        </span>
                        <CouponCopyButton code={coupon.code} />
                      </>
                    )}
                    {coupon.affiliateUrl && (
                      <a
                        href={`/go/${coupon.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900 px-3 py-2 text-xs font-bold"
                      >
                        Redeem
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Store Filter & Deals */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            Latest {store.name} Deals
          </h2>
          <form
            action={`/store/${store.slug}`}
            method="get"
            className="flex flex-wrap gap-2"
          >
            <select
              name="category"
              defaultValue={category}
              aria-label="Filter store deals by category"
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs sm:text-sm bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              name="sort"
              defaultValue={sort}
              aria-label="Sort store deals"
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs sm:text-sm bg-white"
            >
              <option value="latest">Latest</option>
              <option value="discount">Highest Discount</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-[#0f2942] text-white px-3.5 py-1.5 text-xs sm:text-sm font-bold"
            >
              Apply
            </button>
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
              <nav className="flex justify-center items-center gap-4 mt-6 text-sm">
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
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            No active deals listed for {store.name} under this filter.
          </div>
        )}

        {/* Other Stores */}
        <div className="mt-8 bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Explore Other Stores
          </h2>
          <div className="flex flex-wrap gap-2">
            {stores
              .filter((s) => s.id !== store.id)
              .map((s) => (
                <Link
                  key={s.id}
                  href={`/store/${s.slug}`}
                  className="px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:border-blue-500 text-xs font-semibold text-slate-800"
                >
                  {s.name}
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
