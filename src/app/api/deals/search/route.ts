import { NextRequest, NextResponse } from "next/server";
import { queryDeals } from "@/lib/data";
import { checkRateLimit } from "@/lib/rate-limit";

const toNum = (v: string | null, cap: number): number | undefined => {
  if (!v || !v.trim()) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.min(n, cap);
};

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const rate = checkRateLimit(`deal_search_${ip}`, 60, 60000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const sp = new URL(req.url).searchParams;
  const minPrice = toNum(sp.get("minPrice"), 100000000);
  const maxPrice = toNum(sp.get("maxPrice"), 100000000);
  const minDiscount = toNum(sp.get("minDiscount"), 100);
  const maxDiscount = toNum(sp.get("maxDiscount"), 100);

  if (
    (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) ||
    (minDiscount !== undefined &&
      maxDiscount !== undefined &&
      minDiscount > maxDiscount)
  ) {
    return NextResponse.json(
      { error: "Minimum filter values must not exceed maximum values." },
      { status: 400 },
    );
  }

  const sortParam = sp.get("sort");
  const sort =
    sortParam === "discount" ||
    sortParam === "price-low" ||
    sortParam === "price-high" ||
    sortParam === "rating" ||
    sortParam === "popular"
      ? sortParam
      : "latest";

  const dealTypeParam = sp.get("type");
  const dealType =
    dealTypeParam === "LIVE" ||
    dealTypeParam === "HOT" ||
    dealTypeParam === "FLASH" ||
    dealTypeParam === "EXPIRED"
      ? dealTypeParam
      : "";

  const result = await queryDeals({
    q: sp.get("q") || undefined,
    category: sp.get("category") || undefined,
    subcategory: sp.get("subcategory") || undefined,
    store: sp.get("store") || undefined,
    brand: sp.get("brand") || undefined,
    dealType,
    minPrice,
    maxPrice,
    minDiscount,
    maxDiscount,
    rating: toNum(sp.get("rating"), 5),
    minReviews: toNum(sp.get("minReviews"), 1000000),
    isPrime: sp.get("prime") === "true" || sp.get("prime") === "1",
    availability: sp.get("availability") === "all" ? "all" : "in-stock",
    sort,
    page: toNum(sp.get("page"), 10000) ?? 1,
    pageSize: toNum(sp.get("pageSize"), 48) ?? 24,
  });

  return NextResponse.json(result);
}
