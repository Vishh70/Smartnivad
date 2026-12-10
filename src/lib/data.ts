import { cache } from "react";
import { prisma } from "./prisma";
import { Prisma, PublishStatus, DealType } from "@prisma/client";

export const getCategories = cache(async function getCategories() {
  try {
    return await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
  } catch (err) {
    console.error("[getCategories] DB unreachable:", err);
    return [];
  }
});

export const getStores = cache(async function getStores() {
  try {
    return await prisma.store.findMany({
      orderBy: { name: "asc" },
    });
  } catch (err) {
    console.error("[getStores] DB unreachable:", err);
    return [];
  }
});

export async function getBrands() {
  try {
    return await prisma.brand.findMany({
      orderBy: { name: "asc" },
    });
  } catch (err) {
    console.error("[getBrands] DB unreachable:", err);
    return [];
  }
}

export async function getDeals(limit = 20, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: {
        category: true,
        store: true,
        brand: true,
      },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getDeals] DB unreachable:", err);
    return [];
  }
}

export async function getDealBySlug(slug: string) {
  try {
    return await prisma.deal.findUnique({
      where: { slug, status: PublishStatus.PUBLISHED },
      include: {
        category: true,
        store: true,
        brand: true,
      },
    });
  } catch (err) {
    console.error("[getDealBySlug] DB unreachable:", err);
    return null;
  }
}

export async function getFeaturedDeals(limit = 10, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { isFeatured: true, status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getFeaturedDeals] DB unreachable:", err);
    return [];
  }
}

export async function getTrendingDeals(limit = 10, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { isTrending: true, status: PublishStatus.PUBLISHED },
      orderBy: { clicks: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getTrendingDeals] DB unreachable:", err);
    return [];
  }
}

export async function getHotDeals(limit = 10, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { dealType: DealType.HOT, status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getHotDeals] DB unreachable:", err);
    return [];
  }
}

export async function getLiveDeals(limit = 10, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { dealType: DealType.LIVE, status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getLiveDeals] DB unreachable:", err);
    return [];
  }
}

export async function getDealsByCategory(
  categoryId: string,
  limit = 20,
  skip = 0,
) {
  try {
    return await prisma.deal.findMany({
      where: { categoryId, status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getDealsByCategory] DB unreachable:", err);
    return [];
  }
}

export async function getDealsByStore(storeId: string, limit = 20, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { storeId, status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getDealsByStore] DB unreachable:", err);
    return [];
  }
}

export async function getDealsByBrand(brandId: string, limit = 20, skip = 0) {
  try {
    return await prisma.deal.findMany({
      where: { brandId, status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { category: true, store: true, brand: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getDealsByBrand] DB unreachable:", err);
    return [];
  }
}

export async function getProducts(limit = 20, skip = 0) {
  return getDeals(limit, skip);
}

export async function getCoupons(limit = 20, skip = 0) {
  try {
    return await prisma.coupon.findMany({
      where: { status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { store: true, category: true, deal: true },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getCoupons] DB unreachable:", err);
    return [];
  }
}

export async function getQuizPosts(limit = 20, skip = 0) {
  try {
    return await prisma.quizPost.findMany({
      where: { status: PublishStatus.PUBLISHED },
      orderBy: { quizDate: "desc" },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getQuizPosts] DB unreachable:", err);
    return [];
  }
}

export async function getBlogPosts(limit = 20, skip = 0) {
  try {
    return await prisma.blogPost.findMany({
      where: { status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip,
    });
  } catch (err) {
    console.error("[getBlogPosts] DB unreachable:", err);
    return [];
  }
}

export async function getFlashDeals() {
  try {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    return await prisma.deal.findMany({
      where: {
        status: PublishStatus.PUBLISHED,
        expiresAt: { gt: now, lt: in24h },
      },
      orderBy: { expiresAt: "asc" },
      include: { category: true, store: true, brand: true },
      take: 8,
    });
  } catch (err) {
    console.error("[getFlashDeals] DB unreachable:", err);
    return [];
  }
}

export async function getCouponsPreview() {
  try {
    return await prisma.coupon.findMany({
      where: { status: PublishStatus.PUBLISHED },
      orderBy: { createdAt: "desc" },
      include: { store: true, category: true },
      take: 4,
    });
  } catch (err) {
    console.error("[getCouponsPreview] DB unreachable:", err);
    return [];
  }
}

export async function getStoresWithLogos() {
  try {
    return await prisma.store.findMany({
      where: { logoUrl: { not: null } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, logoUrl: true },
    });
  } catch (err) {
    console.error("[getStoresWithLogos] DB unreachable:", err);
    return [];
  }
}

export async function getCategoriesWithHierarchy() {
  try {
    return await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        parent: true,
        subcategories: { orderBy: { name: "asc" } },
        _count: { select: { deals: true } },
      },
    });
  } catch (err) {
    console.error("[getCategoriesWithHierarchy] DB unreachable:", err);
    return [];
  }
}

export async function getSaleEvents(limit = 20) {
  try {
    return await prisma.saleEvent.findMany({
      where: { status: PublishStatus.PUBLISHED },
      orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
      include: {
        store: true,
        _count: { select: { deals: true } },
      },
      take: limit,
    });
  } catch (err) {
    console.error("[getSaleEvents] DB unreachable:", err);
    return [];
  }
}

export async function getSaleEventBySlug(slug: string) {
  try {
    return await prisma.saleEvent.findUnique({
      where: { slug, status: PublishStatus.PUBLISHED },
      include: {
        store: true,
        deals: {
          where: { status: PublishStatus.PUBLISHED },
          include: { category: true, store: true, brand: true },
          orderBy: { discount: "desc" },
        },
      },
    });
  } catch (err) {
    console.error("[getSaleEventBySlug] DB unreachable:", err);
    return null;
  }
}

export interface DealQueryFilters {
  q?: string;
  category?: string;
  subcategory?: string;
  store?: string;
  brand?: string;
  dealType?: "LIVE" | "HOT" | "FLASH" | "EXPIRED" | "";
  minPrice?: number;
  maxPrice?: number;
  minDiscount?: number;
  maxDiscount?: number;
  rating?: number;
  minReviews?: number;
  isPrime?: boolean;
  availability?: "in-stock" | "all";
  sort?:
    | "latest"
    | "discount"
    | "price-low"
    | "price-high"
    | "rating"
    | "popular";
  page?: number;
  pageSize?: number;
}

export async function queryDeals(filters: DealQueryFilters) {
  const page = Math.max(1, Math.min(10000, Math.floor(filters.page ?? 1)));
  const pageSize = Math.max(
    1,
    Math.min(48, Math.floor(filters.pageSize ?? 24)),
  );
  const q = filters.q?.trim().slice(0, 150) || "";

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const andConditions: Prisma.DealWhereInput[] = [];

  if (filters.dealType === "EXPIRED") {
    andConditions.push({
      OR: [{ dealType: DealType.EXPIRED }, { expiresAt: { lte: now } }],
    });
  } else {
    andConditions.push({
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    });
    if (filters.dealType === "HOT") {
      andConditions.push({ dealType: DealType.HOT });
    } else if (filters.dealType === "LIVE") {
      andConditions.push({ dealType: DealType.LIVE });
    } else if (filters.dealType === "FLASH") {
      andConditions.push({ expiresAt: { gt: now, lt: in24h } });
    }
  }

  if (q) {
    andConditions.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
        { brand: { is: { name: { contains: q, mode: "insensitive" } } } },
        { category: { is: { name: { contains: q, mode: "insensitive" } } } },
        { store: { is: { name: { contains: q, mode: "insensitive" } } } },
      ],
    });
  }

  const targetCategorySlug = filters.subcategory || filters.category;
  if (targetCategorySlug) {
    andConditions.push({
      OR: [
        { category: { is: { slug: targetCategorySlug } } },
        { category: { is: { parent: { is: { slug: targetCategorySlug } } } } },
      ],
    });
  }

  const where: Prisma.DealWhereInput = {
    status: PublishStatus.PUBLISHED,
    ...(filters.availability !== "all" ? { inStock: true } : {}),
    AND: andConditions,
    ...(filters.store ? { store: { is: { slug: filters.store } } } : {}),
    ...(filters.brand ? { brand: { is: { slug: filters.brand } } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? { currentPrice: { gte: filters.minPrice, lte: filters.maxPrice } }
      : {}),
    ...(filters.minDiscount !== undefined || filters.maxDiscount !== undefined
      ? {
          discount: {
            gte:
              filters.minDiscount !== undefined
                ? Math.ceil(filters.minDiscount)
                : undefined,
            lte:
              filters.maxDiscount !== undefined
                ? Math.floor(filters.maxDiscount)
                : undefined,
          },
        }
      : {}),
    ...(filters.rating !== undefined
      ? { rating: { gte: filters.rating } }
      : {}),
    ...(filters.minReviews !== undefined
      ? { reviewCount: { gte: filters.minReviews } }
      : {}),
    ...(filters.isPrime ? { isPrime: true } : {}),
  };

  const orderBy: Prisma.DealOrderByWithRelationInput[] =
    filters.sort === "discount"
      ? [{ discount: "desc" }, { createdAt: "desc" }, { id: "desc" }]
      : filters.sort === "price-low"
        ? [{ currentPrice: "asc" }, { id: "asc" }]
        : filters.sort === "price-high"
          ? [{ currentPrice: "desc" }, { id: "desc" }]
          : filters.sort === "rating"
            ? [{ rating: "desc" }, { reviewCount: "desc" }, { id: "desc" }]
            : filters.sort === "popular"
              ? [{ clicks: "desc" }, { views: "desc" }, { id: "desc" }]
              : [{ createdAt: "desc" }, { id: "desc" }];

  try {
    const [total, items] = await prisma.$transaction([
      prisma.deal.count({ where }),
      prisma.deal.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: true,
          store: true,
          brand: true,
        },
      }),
    ]);
    return {
      ok: true as const,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      items,
    };
  } catch (err) {
    console.error("[queryDeals] DB unreachable:", err);
    return {
      ok: false as const,
      total: 0,
      page,
      pageSize,
      totalPages: 1,
      items: [],
    };
  }
}
