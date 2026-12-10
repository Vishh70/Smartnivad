import Link from "next/link";
import { getStores, getDeals, getCoupons } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "All Stores — Online Shopping Deals & Coupons | SmartNivad",
  description:
    "Browse active deals and verified promo codes across Amazon, Flipkart, Myntra, AJIO, Meesho, Tata CLiQ, Croma, Reliance Digital, Nykaa and more.",
  alternates: { canonical: "/store" },
};

export default async function StoresPage() {
  const [stores, deals, coupons] = await Promise.all([
    getStores(),
    getDeals(250),
    getCoupons(200),
  ]);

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
          <span className="font-semibold text-slate-700">Stores</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Store Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Explore verified deals, active coupons and ongoing sale events from
            India&apos;s top merchants.
          </p>
        </div>

        {stores.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stores.map((store) => {
              const storeDeals = deals.filter((d) => d.storeId === store.id);
              const storeCoupons = coupons.filter(
                (c) => c.storeId === store.id,
              );
              return (
                <Link
                  key={store.id}
                  href={`/store/${store.slug}`}
                  className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h2 className="text-lg font-extrabold text-slate-900">
                        {store.name}
                      </h2>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-0.5 shrink-0">
                        {storeDeals.length} Deals
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                      {store.description ||
                        `Latest offers and promo codes on ${store.name}.`}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    <span className="font-semibold text-emerald-700">
                      {storeCoupons.length} Coupon
                      {storeCoupons.length !== 1 ? "s" : ""}
                    </span>
                    <span className="font-bold text-blue-700">
                      Get Offers →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            No stores configured yet.
          </div>
        )}
      </div>
    </div>
  );
}
