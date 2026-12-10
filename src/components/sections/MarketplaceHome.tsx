import Link from "next/link";
import { getDeals, getCouponsPreview, getCategories } from "@/lib/data";
import { DealsMagnetFeed } from "@/components/sections/DealsMagnetFeed";

export async function MarketplaceHome() {
  const [deals, coupons, categories] = await Promise.all([
    getDeals(200),
    getCouponsPreview(),
    getCategories(),
  ]);
  const now = Date.now();
  const active = deals.filter(d => d.inStock && (!d.expiresAt || d.expiresAt.getTime() > now)).map(d=>({id:d.id,slug:d.slug,title:d.title,imageUrl:d.imageUrl,currentPrice:d.currentPrice,originalPrice:d.originalPrice,discount:d.discount,dealType:d.dealType,brand:d.brand ? {name:d.brand.name}:null,store:{name:d.store.name},category:{name:d.category.name},isPriceStale:d.isPriceStale,postedLabel: Math.max(0,Math.floor((now-d.createdAt.getTime())/60000))<60 ? Math.max(0,Math.floor((now-d.createdAt.getTime())/60000))+" min ago" : Math.max(1,Math.floor((now-d.createdAt.getTime())/3600000))+" hr ago"}));
  const activeCoupons = coupons.filter(c => !c.expiresAt || c.expiresAt.getTime()>now);
  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#202735]">
      <div className="bg-[#0b2447] text-white text-center text-xs sm:text-sm py-2 px-4">SmartNivad · Online shopping deals and coupons</div>
      <div className="max-w-[1240px] mx-auto px-3 sm:px-5 py-7">
        <nav aria-label="Deal navigation" className="flex flex-wrap gap-2 mb-4 text-sm font-semibold">{[["/","Latest"],["/deals?type=HOT","Hot deals"],["/deal-finder","Deal Finder"],["/coupons","Coupons"],["/category","Categories"],["/store","Stores"],["/brand","Brands"],["/quiz-answers","Quiz"],["/blog","Blog"]].map(([href,label])=><Link key={href} href={href} className="bg-white border border-slate-200 rounded px-3 py-2 hover:text-blue-700">{label}</Link>)}</nav>
        <section className="bg-white border border-slate-200 rounded-xl px-5 sm:px-8 py-6 mb-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div><p className="text-xs uppercase tracking-[.16em] font-bold text-blue-700 mb-1">India&apos;s deal discovery hub</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Latest Shopping Deals & Offers</h1>
              <p className="text-sm text-slate-500 mt-2">Discover discounts across popular stores, check prices and find coupons.</p>
            </div>
            <Link href="/deal-finder" className="bg-[#ffcc24] text-slate-900 font-bold rounded-md px-5 py-3 text-sm hover:bg-[#f6bd00]">Find Deals →</Link>
          </div>
        </section>
        <DealsMagnetFeed deals={active} categories={categories.map(c=>({id:c.id,slug:c.slug,name:c.name}))} />
        <section className="mt-8 grid lg:grid-cols-[1fr_280px] gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-xl font-bold">Latest Coupons</h2><Link href="/coupons" className="text-sm text-blue-700 font-semibold">View All</Link>
            </div>
            {activeCoupons.length ? <div className="grid sm:grid-cols-2 gap-3">{activeCoupons.slice(0,6).map(coupon => (
              <div key={coupon.id} className="border border-dashed border-slate-300 rounded-lg p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-green-700 mb-1">{coupon.discountText}</div>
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
        <p className="text-xs text-slate-500 mt-6">Prices and availability may change at the retailer. Verify every offer before buying.</p>
      </div>
    </div>
  );
}
