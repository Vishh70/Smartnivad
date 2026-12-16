import Link from "next/link";
import { getCategories, getStores, getBrands, getSaleEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Site Navigation & Directory | SmartNivad",
  description:
    "Browse every public section, store, category, brand, coupon hub, and guide on SmartNivad.",
  alternates: { canonical: "/sitemap-directory" },
};

export default async function SiteDirectoryPage() {
  const [categories, stores, brands, sales] = await Promise.all([
    getCategories(),
    getStores(),
    getBrands(),
    getSaleEvents(20),
  ]);

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto space-y-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            SmartNivad Site Navigation
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Complete directory of deals, deal finder, stores, categories,
            brands, coupons and guides.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <section className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="font-bold text-sm text-slate-900 mb-3 border-b border-slate-100 pb-2">
              Top Pages
            </h2>
            <ul className="space-y-1.5 text-xs text-blue-700 font-medium">
              <li>
                <Link href="/">Homepage</Link>
              </li>
              <li>
                <Link href="/deals">All Deals</Link>
              </li>
              <li>
                <Link href="/deals?type=LIVE">Live Deals</Link>
              </li>
              <li>
                <Link href="/deals?type=HOT">Hot Deals</Link>
              </li>
              <li>
                <Link href="/deals?type=FLASH">Flash Deals</Link>
              </li>
              <li>
                <Link href="/deal-finder">Deal Finder</Link>
              </li>
              <li>
                <Link href="/coupons">Coupons &amp; Promo Codes</Link>
              </li>
              <li>
                <Link href="/sales">Sale Events</Link>
              </li>
              <li>
                <Link href="/compare">Compare Products</Link>
              </li>
              <li>
                <Link href="/quiz-answers">Quiz Answers</Link>
              </li>
              <li>
                <Link href="/blog">Blog</Link>
              </li>
              <li>
                <Link href="/guides">Buying Guides</Link>
              </li>
              <li>
                <Link href="/about">About Us</Link>
              </li>
              <li>
                <Link href="/contact">Contact Us</Link>
              </li>
              <li>
                <Link href="/affiliate-disclosure">Affiliate Disclosure</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/terms">Terms &amp; Conditions</Link>
              </li>
              <li>
                <Link href="/disclaimer">Disclaimer</Link>
              </li>
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="font-bold text-sm text-slate-900 mb-3 border-b border-slate-100 pb-2">
              Stores ({stores.length})
            </h2>
            <ul className="space-y-1.5 text-xs text-blue-700 font-medium">
              {stores.map((s) => (
                <li key={s.id}>
                  <Link href={`/store/${s.slug}`}>
                    {s.name} Deals &amp; Coupons
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="font-bold text-sm text-slate-900 mb-3 border-b border-slate-100 pb-2">
              Categories ({categories.length})
            </h2>
            <ul className="space-y-1.5 text-xs text-blue-700 font-medium max-h-96 overflow-y-auto">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div>
              <h2 className="font-bold text-sm text-slate-900 mb-3 border-b border-slate-100 pb-2">
                Brands ({brands.length})
              </h2>
              <ul className="space-y-1.5 text-xs text-blue-700 font-medium">
                {brands.map((b) => (
                  <li key={b.id}>
                    <Link href={`/brand/${b.slug}`}>{b.name}</Link>
                  </li>
                ))}
              </ul>
            </div>

            {sales.length > 0 && (
              <div>
                <h2 className="font-bold text-sm text-slate-900 mb-3 border-b border-slate-100 pb-2">
                  Sale Events ({sales.length})
                </h2>
                <ul className="space-y-1.5 text-xs text-blue-700 font-medium">
                  {sales.map((ev) => (
                    <li key={ev.id}>
                      <Link href={`/sales/${ev.slug}`}>{ev.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
