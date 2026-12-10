import Link from "next/link";
import { getHotDeals, getLiveDeals, getCouponsPreview, getCategories } from "@/lib/data";
import { DealsMagnetFeed } from "@/components/sections/DealsMagnetFeed";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Deal Discovery Marketplace | SmartNivad",
  description: "Browse discounts, coupons and the latest shopping offers in a clean, DealsMagnet-inspired marketplace.",
};

export default async function MarketplacePage() {
  const [hot, live, coupons, categories] = await Promise.all([
    getHotDeals(),
    getLiveDeals(),
    getCouponsPreview(),
    getCategories(),
  ]);
  const merged = [...hot, ...live];
  const seen = new Set<string>();
  const deals = merged.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#202735]">
      <div className="bg-[#0b2447] text-white text-center text-xs sm:text-sm py-2 px-4">
        SmartNivad Deals · Save more with handpicked online offers
      </div>
      <div className="max-w-[1240px] mx-auto px-3 sm:px-5 py-7">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm mb-4 text-slate-500">
          <Link href="/" className="hover:text-blue-600">Home</Link><span>/</span><span className="text-slate-800">Marketplace</span>
        </div>
        <section className="bg-white border border-slate-200 rounded-xl px-5 sm:px-8 py-6 mb-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div><p className="text-xs uppercase tracking-[.16em] font-bold text-blue-700 mb-1">India's deal discovery hub</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Latest Shopping Deals & Offers</h1>
              <p className="text-sm text-slate-500 mt-2">Discover discounts across popular stores, check prices and find coupons.</p>
            </div>
            <Link href="/coupons" className="bg-[#ffcc24] text-slate-900 font-bold rounded-md px-5 py-3 text-sm hover:bg-[#f6bd00]">Browse Coupons →</Link>
          </div>
        </section>
        <DealsMagnetFeed deals={deals} categories={categories} />
        <section className="mt-8 grid lg:grid-cols-[1fr_280px] gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-xl font-bold">Latest Coupons</h2><Link href="/coupons" className="text-sm text-blue-700 font-semibold">View All</Link>
            </div>
            {coupons.length ? <div className="grid sm:grid-cols-2 gap-3">{coupons.slice(0,6).map(coupon => (
              <div key={coupon.id} className="border border-dashed border-slate-300 rounded-lg p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-green-700 mb-1">Coupon offer</div>
                <h3 className="font-semibold text-sm line-clamp-2 mb-3">{coupon.title}</h3>
                <Link href="/coupons" className="inline-flex rounded bg-blue-700 text-white px-3 py-2 text-xs font-bold">View Coupon</Link>
              </div>
            ))}</div> : <p className="text-sm text-slate-500">Coupons will appear here when available.</p>}
          </div>
          <aside className="bg-white border border-slate-200 rounded-xl p-5 h-fit">
            <h2 className="font-bold text-lg mb-3">Explore More</h2>
            <div className="flex flex-col gap-2 text-sm">
              <Link className="hover:text-blue-700" href="/deals">All Deals →</Link>
              <Link className="hover:text-blue-700" href="/store">Shop by Store →</Link>
              <Link className="hover:text-blue-700" href="/category">Shop by Category →</Link>
              <Link className="hover:text-blue-700" href="/compare">Compare Products →</Link>
              <Link className="hover:text-blue-700" href="/blog">Shopping Guides →</Link>
            </div>
          </aside>
        </section>
        <p className="text-xs text-slate-500 mt-6">Prices and availability may change at the retailer. Verify every offer before buying. SmartNivad is independent of DealsMagnet.</p>
      </div>
    </div>
  );
}
