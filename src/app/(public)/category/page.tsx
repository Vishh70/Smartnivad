import Link from "next/link";
import { getCategoriesWithHierarchy } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop by Category & Subcategory | SmartNivad",
  description:
    "Browse deals, discounts and coupons organized by product categories and subcategories.",
  alternates: { canonical: "/category" },
};

export default async function CategoryIndexPage() {
  const allCategories = await getCategoriesWithHierarchy();
  const parents = allCategories.filter((c) => !c.parentId);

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
          <span className="font-semibold text-slate-700">Categories</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Shop by Category
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Explore active shopping deals and coupons across all categories
              and subcategories.
            </p>
          </div>
          <Link
            href="/deal-finder"
            className="rounded-md bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900 px-4 py-2 text-xs sm:text-sm font-bold"
          >
            Advanced Deal Finder →
          </Link>
        </div>

        {parents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {parents.map((cat) => (
              <div
                key={cat.id}
                className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <Link
                      href={`/category/${cat.slug}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-700"
                    >
                      {cat.name}
                    </Link>
                    <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded px-2 py-0.5 shrink-0">
                      {cat._count.deals} deals
                    </span>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-slate-600 mb-3 line-clamp-2">
                      {cat.description}
                    </p>
                  )}
                  {cat.subcategories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {cat.subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/category/${sub.slug}`}
                          className="text-[11px] font-medium px-2 py-1 rounded bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href={`/category/${cat.slug}`}
                  className="text-xs font-bold text-blue-700 hover:underline mt-2 inline-block"
                >
                  Browse {cat.name} Offers →
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            No categories available yet.
          </div>
        )}
      </div>
    </div>
  );
}
