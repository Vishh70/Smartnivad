"use client";

import { useWishlist } from "@/context/WishlistContext";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/sections/ProductCard";
import { Heart, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useLiveDealsSync } from "@/hooks/useLiveDealsSync";

interface WishlistDeal {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  currentPrice: number;
  originalPrice: number;
  discount: number;
  rating: number;
  affiliateUrl: string;
  dealType: string;
  isTrending: boolean;
  inStock?: boolean;
  isPriceStale?: boolean;
  createdAt: string;
  expiresAt: string | null;
  store: { name: string } | null;
  brand: { name: string } | null;
}

export default function WishlistPage() {
  const { savedDealIds, totalSaved } = useWishlist();
  const [deals, setDeals] = useState<WishlistDeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { syncedDeals, isLiveConnected } = useLiveDealsSync(deals);

  useEffect(() => {
    if (savedDealIds.length === 0) {
      setDeals([]);
      setIsLoading(false);
      return;
    }

    const fetchDeals = async () => {
      setIsLoading(true);
      try {
        const res = await fetch("/api/wishlist-deals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: savedDealIds }),
        });
        if (res.ok) {
          const data = await res.json();
          setDeals(data);
        }
      } catch (err) {
        console.error("Failed to fetch wishlist deals:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDeals();
  }, [savedDealIds]);

  return (
    <div className="min-h-screen bg-[#f6f8fb] py-6 pb-28 text-slate-900">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
            <Heart size={20} className="text-red-600 fill-red-600" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              My Wishlist
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
              <span>
                {totalSaved} {totalSaved === 1 ? "item" : "items"} saved
              </span>
              {isLiveConnected && totalSaved > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Prices
                </span>
              )}
            </p>
          </div>
        </div>

        {isLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-white border border-slate-200 rounded-lg h-72 animate-pulse"
              />
            ))}
          </div>
        )}

        {!isLoading && syncedDeals.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-lg flex flex-col items-center justify-center text-center py-16 px-4">
            <Heart size={36} className="text-slate-300 mb-3" />
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              Your wishlist is empty
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mb-5">
              Tap the heart icon on any deal card to save it here for quick
              access.
            </p>
            <Link
              href="/deals"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f2942] hover:bg-[#173b5e] text-white font-bold text-xs sm:text-sm rounded-md"
            >
              Browse Deals <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {!isLoading && syncedDeals.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {syncedDeals.map((deal) => (
              <ProductCard key={deal.id} product={deal} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
