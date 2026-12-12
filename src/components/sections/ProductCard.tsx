"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock, Flame, Tag, Star } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { SafeImage } from "@/components/ui/SafeImage";
import { WishlistButton } from "@/components/ui/WishlistButton";
import { ShareButton } from "@/components/ui/ShareButton";

export interface DealCardProduct {
  id: string;
  title: string;
  slug: string;
  imageUrl?: string | null;
  image_url?: string;
  currentPrice?: number;
  originalPrice?: number;
  price_text?: string;
  discount?: number;
  rating?: number;
  reviewCount?: number;
  affiliateUrl?: string;
  affiliate_link?: string;
  dealType?: string;
  isTrending?: boolean;
  isPrime?: boolean;
  createdAt?: Date | string;
  storeId?: string;
  expiresAt?: Date | string | null;
  store?: { name: string; slug?: string } | null;
  brand?: { name: string; slug?: string } | null;
  category?: { name: string; slug?: string } | null;
  isPriceStale?: boolean;
  inStock?: boolean;
  lastCheckedAt?: Date | string | null;
}

function formatFreshness(
  createdAt: Date | string | undefined,
  nowMs: number | null,
): string {
  if (!createdAt || nowMs === null) return "";
  const ms = Math.max(0, nowMs - new Date(createdAt).getTime());
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  return `${Math.floor(hr / 24)} d ago`;
}

function formatExpiryLabel(
  expiresAt: Date | string | null | undefined,
  nowMs: number | null,
): {
  label: string;
  expired: boolean;
} | null {
  if (!expiresAt || nowMs === null) return null;
  const diff = new Date(expiresAt).getTime() - nowMs;
  if (diff <= 0) return { label: "Expired", expired: true };
  const hours = Math.floor(diff / 3600000);
  if (hours < 24)
    return { label: `${Math.max(1, hours)}h left`, expired: false };
  const days = Math.floor(hours / 24);
  return { label: `${days}d left`, expired: false };
}

export function ProductCard({
  product,
  priority = false,
}: {
  product: DealCardProduct;
  priority?: boolean;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const imageUrl = product.imageUrl || product.image_url || "";
  const priceLabel =
    typeof product.currentPrice === "number" && product.currentPrice > 0
      ? `₹${formatNumber(product.currentPrice)}`
      : product.price_text || "Check Price";
  const hasMrp =
    typeof product.originalPrice === "number" &&
    typeof product.currentPrice === "number" &&
    product.originalPrice > product.currentPrice;
  const origLabel = hasMrp ? `₹${formatNumber(product.originalPrice!)}` : null;
  const discPct = Math.round(product.discount ?? 0);
  const postedAgo = formatFreshness(product.createdAt, nowMs);
  const expiryInfo = formatExpiryLabel(product.expiresAt, nowMs);
  const isExpired =
    product.dealType === "EXPIRED" || Boolean(expiryInfo?.expired);
  const isOutOfStock = product.inStock === false;

  return (
    <article className="product-card min-w-0 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col h-full">
      {/* Top Visual Area */}
      <div className="relative bg-white aspect-[4/3] border-b border-slate-100 overflow-hidden">
        <Link href={`/product/${product.slug}`} className="block w-full h-full">
          {imageUrl.startsWith("http") || imageUrl.startsWith("/") ? (
            <SafeImage
              src={imageUrl}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
              className="object-contain p-3"
              priority={priority}
              loading={priority ? undefined : "lazy"}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300">
              <Tag size={36} />
            </div>
          )}
        </Link>

        {/* Discount / Status Badge */}
        {isExpired ? (
          <span className="absolute top-2 left-2 rounded bg-slate-700 text-white text-[11px] font-bold px-2 py-0.5">
            Expired
          </span>
        ) : discPct > 0 && !product.isPriceStale ? (
          <span className="absolute top-2 left-2 rounded bg-[#dc2626] text-white text-[11px] font-bold px-2 py-0.5">
            {discPct}% OFF
          </span>
        ) : product.isPriceStale ? (
          <span className="absolute top-2 left-2 rounded bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5">
            Unverified
          </span>
        ) : null}

        {product.dealType === "HOT" && !isExpired && (
          <span
            title="Hot Deal"
            className="absolute bottom-2 left-2 inline-flex items-center gap-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold px-1.5 py-0.5"
          >
            <Flame size={11} className="fill-orange-500 text-orange-500" /> HOT
          </span>
        )}

        {/* Quick Actions: Wishlist & Share */}
        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 z-10">
          <WishlistButton
            dealId={product.id}
            className="w-8 h-8 rounded-full bg-white/95 border border-slate-200 flex items-center justify-center shadow-xs"
          />
          <ShareButton
            title={product.title}
            path={`/product/${product.slug}`}
            className="w-8 h-8 shadow-xs"
          />
        </div>
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1">
        {/* Store & Posting Time */}
        <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
          <span className="font-bold text-blue-700 truncate">
            {product.store?.name || "Store"}
          </span>
          {postedAgo && (
            <span
              className="text-slate-600 inline-flex items-center gap-0.5 shrink-0"
              suppressHydrationWarning
            >
              <Clock size={10} />
              <span suppressHydrationWarning>{postedAgo}</span>
            </span>
          )}
        </div>

        {/* Title */}
        <Link
          href={`/product/${product.slug}`}
          className="text-[13px] font-semibold text-slate-900 leading-[1.35] line-clamp-2 min-h-[36px] hover:text-blue-700 transition-colors"
        >
          {product.title}
        </Link>

        {/* Rating + Stock / Expiry */}
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
          {typeof product.rating === "number" && product.rating > 0 && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
              <Star size={10} className="fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          )}
          {isOutOfStock ? (
            <span className="font-semibold text-red-700 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
              Out of Stock
            </span>
          ) : (
            <span className="font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
              In Stock
            </span>
          )}
          {expiryInfo && !expiryInfo.expired && (
            <span className="font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
              {expiryInfo.label}
            </span>
          )}
        </div>

        {/* Price + View Deal */}
        <div className="mt-auto pt-2.5">
          <div className="flex flex-wrap items-baseline gap-1.5 mb-2.5">
            <strong className="text-base sm:text-lg font-extrabold text-slate-900">
              {priceLabel}
            </strong>
            {origLabel && (
              <del className="text-xs text-slate-600">{origLabel}</del>
            )}
          </div>

          <Link
            href={`/product/${product.slug}`}
            className={`block w-full text-center rounded-md py-2 text-xs sm:text-sm font-bold transition-colors ${
              isExpired || isOutOfStock
                ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                : "bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900"
            }`}
          >
            {isExpired ? "Deal Expired" : "View Deal →"}
          </Link>
        </div>
      </div>
    </article>
  );
}
