import { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a",
        "/api",
        "/dashboard",
        "/profile",
        "/alerts",
        "/wishlist",
        "/login",
        "/register",
        "/access-denied",
        "/go/",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
