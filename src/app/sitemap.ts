import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const staticPages = [
    { path: "", changeFrequency: "daily" as const, priority: 1 },
    { path: "/deals", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/deal-finder", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/coupons", changeFrequency: "daily" as const, priority: 0.8 },
    { path: "/sales", changeFrequency: "daily" as const, priority: 0.8 },
    { path: "/category", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/store", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/brand", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/quiz-answers", changeFrequency: "daily" as const, priority: 0.7 },
    { path: "/blog", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/guides", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/compare", changeFrequency: "weekly" as const, priority: 0.7 },
    {
      path: "/sitemap-directory",
      changeFrequency: "weekly" as const,
      priority: 0.5,
    },
    { path: "/about", changeFrequency: "monthly" as const, priority: 0.4 },
    { path: "/contact", changeFrequency: "monthly" as const, priority: 0.4 },
    {
      path: "/affiliate-disclosure",
      changeFrequency: "monthly" as const,
      priority: 0.3,
    },
    { path: "/privacy", changeFrequency: "monthly" as const, priority: 0.3 },
    { path: "/terms", changeFrequency: "monthly" as const, priority: 0.3 },
    { path: "/disclaimer", changeFrequency: "monthly" as const, priority: 0.3 },
  ];

  const staticUrls = staticPages.map((page) => ({
    url: `${baseUrl}${page.path}`,
    lastModified: new Date(),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  try {
    const [deals, categories, stores, brands, posts, contents, sales, quizzes] =
      await Promise.all([
        prisma.deal.findMany({
          select: { slug: true, updatedAt: true },
          where: { status: "PUBLISHED" },
        }),
        prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
        prisma.store.findMany({ select: { slug: true, updatedAt: true } }),
        prisma.brand.findMany({ select: { slug: true, updatedAt: true } }),
        prisma.blogPost.findMany({
          select: { slug: true, updatedAt: true },
          where: { status: "PUBLISHED" },
        }),
        prisma.content.findMany({
          select: { slug: true, updatedAt: true, type: true },
          where: { status: "PUBLISHED" },
        }),
        prisma.saleEvent.findMany({
          select: { slug: true, updatedAt: true },
          where: { status: "PUBLISHED" },
        }),
        prisma.quizPost.findMany({
          select: { slug: true, updatedAt: true },
          where: { status: "PUBLISHED" },
        }),
      ]);

    const dealUrls = deals.map((deal) => ({
      url: `${baseUrl}/product/${deal.slug}`,
      lastModified: deal.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));

    const categoryUrls = categories.map((cat) => ({
      url: `${baseUrl}/category/${cat.slug}`,
      lastModified: cat.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

    const storeUrls = stores.map((store) => ({
      url: `${baseUrl}/store/${store.slug}`,
      lastModified: store.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

    const brandUrls = brands.map((brand) => ({
      url: `${baseUrl}/brand/${brand.slug}`,
      lastModified: brand.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

    const postUrls = posts.map((post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

    const contentUrls = contents.map((c) => {
      let prefix = "blog";
      if (c.type === "LISTICLE") prefix = "best";
      if (c.type === "REVIEW") prefix = "reviews";
      if (c.type === "GUIDE") prefix = "guides";
      return {
        url: `${baseUrl}/${prefix}/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
    });

    const saleUrls = sales.map((s) => ({
      url: `${baseUrl}/sales/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));

    const quizUrls = quizzes.map((q) => ({
      url: `${baseUrl}/quiz-answers/${q.slug}`,
      lastModified: q.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.6,
    }));

    return [
      ...staticUrls,
      ...dealUrls,
      ...categoryUrls,
      ...storeUrls,
      ...brandUrls,
      ...saleUrls,
      ...postUrls,
      ...contentUrls,
      ...quizUrls,
    ];
  } catch (error) {
    console.error(
      "[sitemap.ts] DB unreachable, returning static sitemap",
      error,
    );
    return staticUrls;
  }
}
