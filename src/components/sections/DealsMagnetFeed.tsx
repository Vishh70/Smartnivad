"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, ArrowUpDown, Tag } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";

type Deal = {
  id: string;
  title: string;
  slug: string;
  imageUrl: string | null;
  currentPrice: number;
  originalPrice: number;
  discount: number;
  dealType: string;
  postedLabel: string;
  isPriceStale: boolean;
  brand?: {name:string} | null;
  store?: { name: string } | null;
  category?: { name: string } | null;
};
type Category = { id: string; name: string; slug: string };

export function DealsMagnetFeed({ deals, categories }: { deals: Deal[]; categories: Category[] }) {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("latest");
  const [minDiscount, setMinDiscount] = useState(0);
  const [limit, setLimit] = useState(24);
  const visible = useMemo(() => {
    const words = query.trim().toLowerCase();
    const filtered = deals.filter(d =>
      (tab === "all" || d.dealType === tab) &&
      (!words || [d.title, d.store?.name, d.category?.name, d.brand?.name].some(s => s?.toLowerCase().includes(words))) &&
      (category === "all" || d.category?.name?.toLowerCase() === category.toLowerCase()) &&
      (Number(d.discount) || 0) >= minDiscount
    );
    if (sort === "discount") return [...filtered].sort((a,b) => b.discount-a.discount);
    if (sort === "price-low") return [...filtered].sort((a,b) => a.currentPrice-b.currentPrice);
    if (sort === "price-high") return [...filtered].sort((a,b) => b.currentPrice-a.currentPrice);
    return filtered;
  }, [deals, query, category, sort, minDiscount, tab]);
  const inr = (n: number) => "₹" + Number(n).toLocaleString("en-IN");

  return (
    <section aria-label="Shopping deal feed" className="grid lg:grid-cols-[228px_minmax(0,1fr)] gap-5">
      <aside className="bg-white border border-slate-200 rounded-xl p-4 h-fit">
        <div className="font-bold text-sm flex items-center gap-2 mb-4"><SlidersHorizontal size={17}/> Filter Deals</div>
        <label htmlFor="sn-search" className="text-xs font-semibold text-slate-600">Search products, brands or stores</label>
        <div className="relative mt-1 mb-4">
          <Search size={16} className="absolute top-3 left-3 text-slate-400"/>
          <input id="sn-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search deals..." className="w-full border border-slate-200 rounded-md text-sm pl-9 pr-3 py-2.5 outline-none focus:border-blue-500"/>
        </div>
        <label htmlFor="sn-category" className="text-xs font-semibold text-slate-600">Category</label>
        <select id="sn-category" value={category} onChange={e=>setCategory(e.target.value)} className="w-full border border-slate-200 rounded-md text-sm px-2 py-2.5 mt-1 mb-4 bg-white">
          <option value="all">All Categories</option>
          {categories.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <label htmlFor="sn-discount" className="text-xs font-semibold text-slate-600">Minimum Discount: {minDiscount}%</label>
        <input id="sn-discount" type="range" min="0" max="90" step="10" value={minDiscount} onChange={e=>setMinDiscount(Number(e.target.value))} className="w-full accent-blue-700 mt-3 mb-4"/>
        <button type="button" onClick={()=>{setTab("all");setQuery("");setCategory("all");setMinDiscount(0);setSort("latest");setLimit(24);}} className="text-blue-700 text-sm font-semibold underline">Clear filters</button>
        <div className="mt-6 pt-4 border-t border-slate-100">
          <div className="text-sm font-bold mb-2">Quick Links</div>
          <nav className="flex flex-col gap-2 text-sm text-slate-600">
            <Link href="/deal-finder" className="hover:text-blue-700 font-semibold">Advanced Deal Finder →</Link>
            <Link href="/deals?type=HOT" className="hover:text-blue-700">🔥 Hot Deals</Link>
            <Link href="/coupons" className="hover:text-blue-700">🎟️ Coupons</Link>
            <Link href="/store" className="hover:text-blue-700">🏬 All Stores</Link>
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2 mb-3" aria-label="Deal type">{[["all","Latest Deals"],["LIVE","Live Deals"],["HOT","Hot Deals"]].map(([value,label])=><button type="button" key={value} aria-pressed={tab===value} onClick={()=>{setTab(value);setLimit(24);}} className={"px-4 py-2 rounded-md border text-sm font-semibold "+(tab===value?"bg-blue-700 text-white border-blue-700":"bg-white border-slate-200 text-slate-700")}>{label}</button>)}<Link href="/coupons" className="px-4 py-2 rounded-md border bg-white border-slate-200 text-sm font-semibold">Coupons</Link></div>
        <div className="bg-white border border-slate-200 rounded-xl mb-4 px-4 py-3 flex flex-wrap justify-between items-center gap-3">
          <div><h2 className="font-extrabold text-lg">Today's Top Deals</h2><p className="text-xs text-slate-500">{visible.length} matches in recent feed</p></div>
          <label className="flex items-center gap-2 text-sm text-slate-600"><ArrowUpDown size={15}/><span className="sr-only sm:not-sr-only">Sort:</span>
            <select aria-label="Sort deals" value={sort} onChange={e=>setSort(e.target.value)} className="bg-white border border-slate-200 rounded px-2 py-2 text-sm">
              <option value="latest">Latest</option><option value="discount">Highest Discount</option>
              <option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option>
            </select>
          </label>
        </div>
        {visible.length ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {visible.slice(0,limit).map(deal => (
                <article key={deal.id} className="min-w-0 bg-white border border-slate-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow flex flex-col">
                  <Link href={`/product/${deal.slug}`} className="relative block bg-white aspect-[4/3] overflow-hidden">
                    {deal.imageUrl ? <SafeImage src={deal.imageUrl} alt={deal.title} fill sizes="(max-width: 640px) 50vw, 220px" className="object-contain p-3 hover:scale-105 transition-transform" /> :
                      <div className="w-full h-full flex items-center justify-center text-slate-300"><Tag size={48}/></div>}
                    {deal.discount > 0 && <span className="absolute top-2 left-2 bg-[#e53333] text-white text-xs font-bold rounded px-2 py-1">{Math.round(deal.discount)}% OFF</span>}
                  </Link>
                  <div className="p-3 flex flex-col flex-1">
                    <p className="text-[11px] text-blue-700 font-semibold truncate mb-1">{deal.store?.name || "Online deal"} · {deal.postedLabel}</p>
                    <Link href={`/product/${deal.slug}`} className="text-[13px] font-semibold text-slate-800 leading-[1.45] line-clamp-2 min-h-[38px] hover:text-blue-700">{deal.title}</Link>
                    <div className="mt-auto pt-3">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <strong className="text-lg text-slate-900">{inr(deal.currentPrice)}</strong>
                        {deal.originalPrice > deal.currentPrice && <del className="text-xs text-slate-400">{inr(deal.originalPrice)}</del>}
                      </div>
                      {deal.isPriceStale && <p className="text-xs text-amber-700">Price needs rechecking</p>}
                      <Link href={`/product/${deal.slug}`} className="mt-3 bg-[#ffcc24] hover:bg-[#efbb16] text-slate-900 rounded-md py-2.5 block text-center text-sm font-extrabold">View Deal →</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {visible.length > limit && <div className="text-center mt-6"><button type="button" onClick={()=>setLimit(l=>l+24)} className="border border-blue-700 text-blue-700 font-bold rounded-md px-6 py-3 hover:bg-blue-50">Load More Deals</button></div>}
          </>
        ) : <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-slate-500">No deals match these filters. Try clearing the search or lowering the minimum discount.</div>}
      </div>
    </section>
  );
}
