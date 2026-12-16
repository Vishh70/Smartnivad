"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import {
  ProductCard,
  type DealCardProduct,
} from "@/components/sections/ProductCard";

type FeedDeal = DealCardProduct & {
  category?: { name: string; slug: string } | null;
  store?: { name: string; slug: string } | null;
  brand?: { name: string; slug: string } | null;
};

type CategoryItem = { id: string; name: string; slug: string };
type StoreItem = { id: string; name: string; slug: string };

interface DealsMagnetFeedProps {
  deals: FeedDeal[];
  categories: CategoryItem[];
  stores?: StoreItem[];
}

export function DealsMagnetFeed({
  deals,
  categories,
  stores = [],
}: DealsMagnetFeedProps) {
  const [tab, setTab] = useState<"all" | "LIVE" | "HOT" | "TRENDING" | "FLASH">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [store, setStore] = useState("all");
  const [sort, setSort] = useState("latest");
  const [minDiscount, setMinDiscount] = useState(0);
  const [limit, setLimit] = useState(24);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const visible = useMemo(() => {
    const words = query.trim().toLowerCase();
    const now = nowMs ?? 0;
    const in24h = now + 24 * 60 * 60 * 1000;

    const filtered = deals.filter((d) => {
      if (tab === "LIVE" && d.dealType !== "LIVE") return false;
      if (tab === "HOT" && d.dealType !== "HOT") return false;
      if (tab === "TRENDING" && !d.isTrending) return false;
      if (tab === "FLASH") {
        if (!d.expiresAt) return false;
        const exp = new Date(d.expiresAt).getTime();
        if (nowMs === null) return exp > Date.now();
        if (!(exp > now && exp < in24h)) return false;
      }

      if (
        words &&
        ![d.title, d.store?.name, d.category?.name, d.brand?.name].some((s) =>
          s?.toLowerCase().includes(words),
        )
      ) {
        return false;
      }

      if (
        category !== "all" &&
        d.category?.slug?.toLowerCase() !== category.toLowerCase() &&
        d.category?.name?.toLowerCase() !== category.toLowerCase()
      ) {
        return false;
      }

      if (
        store !== "all" &&
        d.store?.slug?.toLowerCase() !== store.toLowerCase() &&
        d.store?.name?.toLowerCase() !== store.toLowerCase()
      ) {
        return false;
      }

      return (Number(d.discount) || 0) >= minDiscount;
    });

    if (sort === "discount") {
      return [...filtered].sort(
        (a, b) => (b.discount ?? 0) - (a.discount ?? 0),
      );
    }
    if (sort === "price-low") {
      return [...filtered].sort(
        (a, b) => (a.currentPrice ?? 0) - (b.currentPrice ?? 0),
      );
    }
    if (sort === "price-high") {
      return [...filtered].sort(
        (a, b) => (b.currentPrice ?? 0) - (a.currentPrice ?? 0),
      );
    }
    return filtered;
  }, [deals, query, category, store, sort, minDiscount, tab, nowMs]);

  const tabs: Array<{ id: typeof tab; label: string }> = [
    { id: "all", label: "Latest Deals" },
    { id: "HOT", label: "Hot Deals" },
    { id: "LIVE", label: "Live Deals" },
    { id: "TRENDING", label: "Trending" },
    { id: "FLASH", label: "Flash Deals" },
  ];

  return (
    <section
      aria-label="Shopping deal feed"
      className="grid lg:grid-cols-[235px_minmax(0,1fr)] gap-4"
    >
      {/* Left Filter Sidebar */}
      <aside className="order-2 lg:order-1 bg-white border border-slate-200 rounded-lg p-4 h-fit">
        <div className="font-bold text-sm flex items-center gap-2 mb-3 text-slate-900">
          <SlidersHorizontal size={16} /> Filter Feed
        </div>

        <label
          htmlFor="sn-search"
          className="text-xs font-semibold text-slate-600"
        >
          Keyword
        </label>
        <div className="relative mt-1 mb-3">
          <Search
            size={15}
            className="absolute top-2.5 left-2.5 text-slate-400"
          />
          <input
            id="sn-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Product, brand, store..."
            className="w-full border border-slate-200 rounded-md text-sm pl-8 pr-2.5 py-2 outline-none focus:border-blue-600"
          />
        </div>

        <label
          htmlFor="sn-category"
          className="text-xs font-semibold text-slate-600"
        >
          Category
        </label>
        <select
          id="sn-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full border border-slate-200 rounded-md text-sm px-2 py-2 mt-1 mb-3 bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        {stores.length > 0 && (
          <>
            <label
              htmlFor="sn-store"
              className="text-xs font-semibold text-slate-600"
            >
              Store
            </label>
            <select
              id="sn-store"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              className="w-full border border-slate-200 rounded-md text-sm px-2 py-2 mt-1 mb-3 bg-white"
            >
              <option value="all">All Stores</option>
              {stores.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </>
        )}

        <label
          htmlFor="sn-discount"
          className="text-xs font-semibold text-slate-600"
        >
          Minimum Discount: {minDiscount}%
        </label>
        <input
          id="sn-discount"
          type="range"
          min="0"
          max="90"
          step="10"
          value={minDiscount}
          onChange={(e) => setMinDiscount(Number(e.target.value))}
          className="w-full accent-blue-700 mt-2 mb-3"
        />

        <button
          type="button"
          onClick={() => {
            setTab("all");
            setQuery("");
            setCategory("all");
            setStore("all");
            setMinDiscount(0);
            setSort("latest");
            setLimit(24);
          }}
          className="text-blue-700 text-xs font-semibold underline"
        >
          Clear filters
        </button>

        <div className="mt-5 pt-3 border-t border-slate-100">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
            Quick Tools
          </div>
          <nav className="flex flex-col gap-0.5 text-xs font-semibold text-slate-700">
            <Link
              href="/deal-finder"
              className="hover:text-blue-700 text-blue-700 py-1.5 min-h-[28px] inline-flex items-center"
            >
              Advanced Deal Finder →
            </Link>
            <Link
              href="/deals?type=HOT"
              className="hover:text-blue-700 py-1.5 min-h-[28px] inline-flex items-center"
            >
              Hot Deals Feed
            </Link>
            <Link
              href="/coupons"
              className="hover:text-blue-700 py-1.5 min-h-[28px] inline-flex items-center"
            >
              Verified Coupons
            </Link>
            <Link
              href="/sales"
              className="hover:text-blue-700 py-1.5 min-h-[28px] inline-flex items-center"
            >
              Upcoming Sale Events
            </Link>
            <Link
              href="/store"
              className="hover:text-blue-700 py-1.5 min-h-[28px] inline-flex items-center"
            >
              Shop by Store
            </Link>
          </nav>
        </div>
      </aside>

      {/* Main Feed Column */}
      <div className="order-1 lg:order-2 min-w-0">
        {/* Feed Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-3" aria-label="Deal type">
          {tabs.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={tab === item.id}
              onClick={() => {
                setTab(item.id);
                setLimit(24);
              }}
              className={`px-3.5 py-2 rounded-md border text-xs sm:text-sm font-semibold transition-colors ${
                tab === item.id
                  ? "bg-[#0f2942] text-white border-[#0f2942]"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              {item.label}
            </button>
          ))}
          <Link
            href="/coupons"
            className="px-3.5 py-2 rounded-md border bg-white border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-700"
          >
            Coupons
          </Link>
        </div>

        {/* Sort & Match Bar */}
        <div className="bg-white border border-slate-200 rounded-lg mb-3 px-4 py-2.5 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="font-bold text-base sm:text-lg text-slate-900">
              Today&apos;s Top Deals
            </h2>
            <p className="text-xs text-slate-600">
              {visible.length} active deal{visible.length !== 1 ? "s" : ""}{" "}
              shown
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
            <ArrowUpDown size={14} />
            <span className="sr-only sm:not-sr-only">Sort:</span>
            <select
              aria-label="Sort deals"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs sm:text-sm text-slate-900"
            >
              <option value="latest">Latest</option>
              <option value="discount">Highest Discount</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </label>
        </div>

        {/* Deal Cards Grid */}
        {visible.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {visible.slice(0, limit).map((deal, idx) => (
                <ProductCard key={deal.id} product={deal} priority={idx < 2} />
              ))}
            </div>
            {visible.length > limit && (
              <div className="text-center mt-5">
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + 24)}
                  className="border border-[#0f2942] text-[#0f2942] bg-white font-bold text-sm rounded-md px-6 py-2.5 hover:bg-slate-50"
                >
                  Load More Deals
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-slate-500 text-sm">
            No deals match these filters. Try clearing your search or using{" "}
            <Link
              href="/deal-finder"
              className="text-blue-700 font-semibold underline"
            >
              Advanced Deal Finder
            </Link>
            .
          </div>
        )}
      </div>
    </section>
  );
}
