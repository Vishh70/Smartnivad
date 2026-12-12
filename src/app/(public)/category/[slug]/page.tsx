import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoriesWithHierarchy, getStores, queryDeals } from "@/lib/data";
import { ProductCard } from "@/components/sections/ProductCard";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getCategoriesWithHierarchy();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return { title: "Category Not Found" };
  return {
    title: category.seoTitle || `${category.name} Deals & Offers | SmartNivad`,
    description:
      category.seoDesc ||
      category.description ||
      `Browse the latest verified ${category.name} deals and discounts on SmartNivad.`,
    alternates: { canonical: `/category/${category.slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Params>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [allCategories, stores] = await Promise.all([
    getCategoriesWithHierarchy(),
    getStores(),
  ]);

  const category = allCategories.find((c) => c.slug === slug);
  if (!category) notFound();

  const store = one(sp.store);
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
    category: category.slug,
    store,
    sort,
    page,
    pageSize: 24,
  });

  const buildUrl = (overrides: Record<string, string>) => {
    const q = new URLSearchParams();
    const merged = { store, sort, ...overrides };
    for (const [k, v] of Object.entries(merged)) {
      if (v) q.set(k, v);
    }
    const qs = q.toString();
    return qs
      ? `/category/${category.slug}?${qs}`
      : `/category/${category.slug}`;
  };

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap gap-1.5 text-xs text-slate-500 mb-3"
        >
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <Link href="/category" className="hover:text-blue-700">
            Categories
          </Link>
          {category.parent && (
            <>
              <span>/</span>
              <Link
                href={`/category/${category.parent.slug}`}
                className="hover:text-blue-700"
              >
                {category.parent.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-semibold text-slate-700">{category.name}</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
            {category.name} Deals &amp; Offers
          </h1>
          {category.description && (
            <p className="text-xs sm:text-sm text-slate-600 mb-4">
              {category.description}
            </p>
          )}

          {category.subcategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="text-xs font-bold text-slate-500 uppercase">
                Subcategories:
              </span>
              {category.subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/category/${sub.slug}`}
                  className="px-3 py-1 rounded bg-slate-100 hover:bg-blue-50 text-xs font-semibold text-slate-800 hover:text-blue-700"
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          )}

          <form
            action={`/category/${category.slug}`}
            method="get"
            className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100"
          >
            <select
              name="store"
              defaultValue={store}
              aria-label="Filter by store"
              className="rounded-md border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
            >
              <option value="">All Stores</option>
              {stores.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              name="sort"
              defaultValue={sort}
              aria-label="Sort category deals"
              className="rounded-md border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
            >
              <option value="latest">Latest Deals</option>
              <option value="discount">Highest Discount</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="popular">Most Popular</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white px-4 py-2 text-xs sm:text-sm font-bold"
            >
              Filter
            </button>
            <span className="ml-auto text-xs text-slate-500 font-medium">
              {result.total.toLocaleString("en-IN")} deal
              {result.total !== 1 ? "s" : ""} found
            </span>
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
                aria-label="Category pagination"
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
              No active deals in {category.name}
            </h2>
            <p className="text-sm text-slate-500 mb-4">
              Try another store filter or browse all active deals across
              SmartNivad.
            </p>
            <Link
              href="/deals"
              className="inline-block rounded-md bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
            >
              Browse All Deals
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
