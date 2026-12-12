import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/sections/ProductCard";
import { getBrands, queryDeals } from "@/lib/data";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brands = await getBrands();
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) return { title: "Brand Not Found" };
  return {
    title: brand.seoTitle || `${brand.name} Deals & Offers | SmartNivad`,
    description:
      brand.seoDesc ||
      brand.description ||
      `Find the latest verified ${brand.name} deals on SmartNivad.`,
    alternates: { canonical: `/brand/${brand.slug}` },
  };
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Params>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const brands = await getBrands();
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) notFound();

  const sortRaw = one(sp.sort) || "discount";
  const sort =
    sortRaw === "latest" ||
    sortRaw === "price-low" ||
    sortRaw === "price-high" ||
    sortRaw === "rating" ||
    sortRaw === "popular"
      ? sortRaw
      : "discount";
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const result = await queryDeals({
    brand: brand.slug,
    sort,
    page,
    pageSize: 24,
  });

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
          <Link href="/brand" className="hover:text-blue-700">
            Brands
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-700">{brand.name}</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {brand.name} Deals &amp; Offers
            </h1>
            {brand.description && (
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {brand.description}
              </p>
            )}
          </div>
          <span className="px-3 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
            {result.total} Active Deals
          </span>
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
                    href={`/brand/${brand.slug}?sort=${sort}&page=${result.page - 1}`}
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
                    href={`/brand/${brand.slug}?sort=${sort}&page=${result.page + 1}`}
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
            No active deals for {brand.name} right now.
          </div>
        )}
      </div>
    </div>
  );
}
