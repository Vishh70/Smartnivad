"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Copy,
  Check,
  ExternalLink,
  Clock,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { CouponWithRelations, PrismaCategory, PrismaStore } from "@/types";

function CouponCard({
  coupon,
  store,
  cat,
}: {
  coupon: CouponWithRelations & {
    isVerified?: boolean;
    instructions?: string | null;
  };
  store: PrismaStore | undefined;
  cat: PrismaCategory | undefined;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!coupon.code) return;
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const daysLeft = coupon.expiresAt
    ? Math.ceil((new Date(coupon.expiresAt).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <article className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
      <div className="h-1 w-full bg-[#0f2942]" />
      <div className="p-4 flex flex-col gap-2.5 flex-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
            {coupon.discountText}
          </span>
          <div className="flex items-center gap-1.5">
            {coupon.isVerified !== false && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                <ShieldCheck size={12} /> Verified
              </span>
            )}
            {cat && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {cat.name}
              </span>
            )}
          </div>
        </div>

        <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2">
          {coupon.title}
        </h3>

        {coupon.description && (
          <p className="text-xs text-slate-600 line-clamp-2">
            {coupon.description}
          </p>
        )}

        {coupon.instructions && (
          <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
            <strong>How to apply:</strong> {coupon.instructions}
          </p>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500 mt-auto pt-1">
          <span className="font-bold text-blue-700">
            {store?.name ?? "Store"}
          </span>
          {daysLeft !== null && (
            <span
              className={`flex items-center gap-1 font-medium ${
                daysLeft <= 1 ? "text-red-600" : "text-slate-500"
              }`}
            >
              <Clock size={11} />
              {daysLeft <= 0 ? "Expires today" : `${daysLeft}d left`}
            </span>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 flex gap-2">
        {coupon.code ? (
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 flex items-center justify-between gap-2 px-3 py-2 rounded-md border-2 border-dashed border-blue-400 bg-blue-50/50 hover:bg-blue-50 transition-colors"
          >
            <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 tracking-wider">
              {coupon.code}
            </span>
            <span className="text-xs font-bold text-blue-700 inline-flex items-center gap-1">
              {copied ? (
                <>
                  <Check size={13} className="text-emerald-600" /> Copied
                </>
              ) : (
                <>
                  <Copy size={13} /> Copy
                </>
              )}
            </span>
          </button>
        ) : (
          <span className="flex-1 flex items-center justify-center px-3 py-2 rounded-md bg-slate-100 text-xs font-semibold text-slate-600">
            No Code Needed
          </span>
        )}
        {coupon.affiliateUrl && (
          <a
            href={`/go/${coupon.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Activate ${coupon.title}`}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-md bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900 font-bold text-xs"
          >
            Redeem <ExternalLink size={13} />
          </a>
        )}
      </div>

      {coupon.terms && (
        <p className="text-[11px] text-slate-500 px-4 pb-3 border-t border-slate-100 pt-2.5">
          T&amp;C: {coupon.terms}
        </p>
      )}
    </article>
  );
}

export function CouponsClient({
  coupons,
  stores,
  categories,
}: {
  coupons: CouponWithRelations[];
  stores: PrismaStore[];
  categories: PrismaCategory[];
}) {
  const [query, setQuery] = useState("");
  const [activeStore, setActiveStore] = useState("");
  const [activeCategory, setActiveCategory] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coupons.filter((c) => {
      const storeMatch = !activeStore || (c.storeId ?? "") === activeStore;
      const catMatch =
        !activeCategory || (c.categoryId ?? "") === activeCategory;
      const qMatch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.code?.toLowerCase().includes(q) ?? false) ||
        (c.description?.toLowerCase().includes(q) ?? false);
      return storeMatch && catMatch && qMatch;
    });
  }, [coupons, activeStore, activeCategory, query]);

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
          <span className="font-semibold text-slate-700">Coupons</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Verified Coupons &amp; Promo Codes
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Click any code to copy and apply at checkout — verified offers
                with clear terms.
              </p>
            </div>
            <div className="relative w-full md:w-72">
              <Search
                size={15}
                className="absolute left-3 top-2.5 text-slate-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search coupons or codes..."
                aria-label="Search coupons"
                className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2 text-sm bg-white"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex gap-1.5 flex-wrap items-center">
              <span className="text-xs font-bold text-slate-500 mr-1">
                Store:
              </span>
              <button
                type="button"
                onClick={() => setActiveStore("")}
                className={`px-3 py-1 rounded-md text-xs font-semibold border ${
                  !activeStore
                    ? "bg-[#0f2942] border-[#0f2942] text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                All Stores
              </button>
              {stores.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() =>
                    setActiveStore(activeStore === s.id ? "" : s.id)
                  }
                  className={`px-3 py-1 rounded-md text-xs font-semibold border ${
                    activeStore === s.id
                      ? "bg-[#0f2942] border-[#0f2942] text-white"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5 flex-wrap items-center">
              <span className="text-xs font-bold text-slate-500 mr-1">
                Category:
              </span>
              <button
                type="button"
                onClick={() => setActiveCategory("")}
                className={`px-3 py-1 rounded-md text-xs font-semibold border ${
                  !activeCategory
                    ? "bg-blue-700 border-blue-700 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                All
              </button>
              {categories.slice(0, 10).map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() =>
                    setActiveCategory(activeCategory === c.id ? "" : c.id)
                  }
                  className={`px-3 py-1 rounded-md text-xs font-semibold border ${
                    activeCategory === c.id
                      ? "bg-blue-700 border-blue-700 text-white"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 mb-3 font-medium">
          {filtered.length} coupon{filtered.length !== 1 ? "s" : ""} available
        </p>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((coupon) => {
              const store = stores.find((s) => s.id === coupon.storeId);
              const cat = categories.find((c) => c.id === coupon.categoryId);
              return (
                <CouponCard
                  key={coupon.id}
                  coupon={coupon}
                  store={store}
                  cat={cat}
                />
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
            <p className="text-slate-600 text-sm mb-3">
              No coupons match your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveStore("");
                setActiveCategory("");
              }}
              className="rounded-md bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
