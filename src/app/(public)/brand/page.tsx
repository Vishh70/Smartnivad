import Link from "next/link";
import { getBrands, getDeals } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "All Brands — Deals by Brand | SmartNivad",
  description:
    "Browse active deals and price drops from top brands on SmartNivad.",
  alternates: { canonical: "/brand" },
};

export default async function BrandsPage() {
  const [brands, deals] = await Promise.all([getBrands(), getDeals(250)]);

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
          <span className="font-semibold text-slate-700">Brands</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Shop by Brand
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Find active price drops and verified discounts from your preferred
            brands.
          </p>
        </div>

        {brands.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {brands.map((brand) => {
              const brandDeals = deals.filter((d) => d.brandId === brand.id);
              return (
                <Link
                  key={brand.id}
                  href={`/brand/${brand.slug}`}
                  className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-1">
                      {brand.name}
                    </h2>
                    {brand.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                        {brand.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="font-semibold text-blue-700">
                      {brandDeals.length} Deal
                      {brandDeals.length !== 1 ? "s" : ""}
                    </span>
                    <span className="text-slate-500">View →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            No brands available yet.
          </div>
        )}
      </div>
    </div>
  );
}
