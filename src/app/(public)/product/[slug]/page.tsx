export const revalidate = 3600;

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Star,
  CheckCircle,
  XCircle,
  Tag,
  Clock,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import dynamic from "next/dynamic";
import { ProductCard } from "@/components/sections/ProductCard";
import { PriceDropAlert } from "@/components/ui/PriceDropAlert";
import { SafeImage } from "@/components/ui/SafeImage";
import { WishlistButton } from "@/components/ui/WishlistButton";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { CardOffersSection } from "@/components/ui/CardOffersSection";
import {
  ShareDealButtons,
  CompactShareIcon,
} from "@/components/ui/ShareDealButtons";
import { getDealBySlug, getDealsByCategory, getCoupons } from "@/lib/data";
import { formatNumber } from "@/lib/format";
import { getApplicableOffersForProduct } from "@/lib/offers/service";
import { getSiteUrl } from "@/lib/site";

const PriceHistoryChart = dynamic(() =>
  import("@/components/ui/PriceHistoryChart").then(
    (mod) => mod.PriceHistoryChart,
  ),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getDealBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title:
      product.seoTitle || `${product.title} — Best Price & Deal | SmartNivad`,
    description:
      product.seoDesc ||
      product.description ||
      `${product.title} available at ₹${formatNumber(product.currentPrice)} on ${product.store?.name || "online store"}.`,
    keywords: product.tags?.length ? product.tags : undefined,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.seoTitle || product.title,
      description: product.seoDesc || product.description || undefined,
      images: product.imageUrl ? [{ url: product.imageUrl }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: product.seoTitle || product.title,
      description: product.seoDesc || product.description || undefined,
      images: product.imageUrl ? [product.imageUrl] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getDealBySlug(slug);
  if (!product) notFound();

  const [relatedProductsRaw, allCoupons, bankOfferResult] = await Promise.all([
    getDealsByCategory(product.categoryId, 12),
    getCoupons(20),
    getApplicableOffersForProduct({
      price: product.currentPrice,
      storeName: product.store?.name,
      categorySlug: product.category?.slug,
    }),
  ]);

  const relatedProducts = relatedProductsRaw
    .filter((p) => p.id !== product.id)
    .slice(0, 8);

  const storeCoupons = allCoupons
    .filter(
      (c) =>
        (c.dealId === product.id || c.storeId === product.storeId) &&
        (!c.expiresAt || new Date(c.expiresAt).getTime() > Date.now()),
    )
    .slice(0, 3);

  const prosList = product.pros ? product.pros.split("\n").filter(Boolean) : [];
  const consList = product.cons ? product.cons.split("\n").filter(Boolean) : [];

  const priceLabel = `₹${formatNumber(product.currentPrice)}`;
  const hasOriginal =
    product.originalPrice && product.originalPrice > product.currentPrice;
  const origLabel = hasOriginal
    ? `₹${formatNumber(product.originalPrice)}`
    : "";
  const totalSavings = hasOriginal
    ? Math.round(product.originalPrice - product.currentPrice)
    : 0;

  const isExpired =
    product.dealType === "EXPIRED" ||
    (product.expiresAt && new Date(product.expiresAt).getTime() <= Date.now());
  const hasFutureExpiry =
    product.expiresAt && new Date(product.expiresAt).getTime() > Date.now();
  const hasAff = !!(product.affiliateUrl && product.affiliateUrl !== "#");
  const affiliateUrl = hasAff && product.slug ? `/go/${product.slug}` : "#";
  const siteUrl = getSiteUrl();

  const specsObject =
    product.specifications &&
    typeof product.specifications === "object" &&
    !Array.isArray(product.specifications)
      ? (product.specifications as Record<string, unknown>)
      : null;

  const productJsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.title,
    image: product.imageUrl,
    description: product.aiSummary ?? product.description,
    brand: {
      "@type": "Brand",
      name: product.brand?.name ?? "SmartNivad Listed Brand",
    },
    offers: {
      "@type": "Offer",
      url:
        affiliateUrl !== "#"
          ? `${siteUrl}${affiliateUrl}`
          : `${siteUrl}/product/${product.slug}`,
      priceCurrency: "INR",
      price: product.currentPrice,
      availability:
        product.inStock && !isExpired
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(product.rating > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            bestRating: "5",
            worstRating: "1",
            ratingCount: Math.max(1, product.reviewCount || product.views || 1),
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      ...(product.category
        ? [
            {
              "@type": "ListItem",
              position: 2,
              name: product.category.name,
              item: `${siteUrl}/category/${product.category.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.category ? 3 : 2,
        name: product.title,
        item: `${siteUrl}/product/${product.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] py-6 pb-28 lg:pb-16 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="max-w-[1280px] mx-auto px-3 sm:px-5">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-4"
        >
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          {product.category && (
            <>
              <Link
                href={`/category/${product.category.slug}`}
                className="hover:text-blue-700"
              >
                {product.category.name}
              </Link>
              <span>/</span>
            </>
          )}
          {product.store && (
            <>
              <Link
                href={`/store/${product.store.slug}`}
                className="hover:text-blue-700"
              >
                {product.store.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-slate-800 font-semibold line-clamp-1">
            {product.title}
          </span>
        </nav>

        {/* Expired Banner */}
        {isExpired && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 flex items-center gap-2"
          >
            <AlertTriangle size={18} className="text-amber-600 shrink-0" />
            This deal has expired or ended at the retailer. Check related deals
            below for current prices.
          </div>
        )}

        {/* Top Product Summary Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Image Column */}
            <div className="lg:col-span-5">
              <div className="relative aspect-square max-h-[380px] mx-auto rounded-lg border border-slate-200 bg-white p-4 flex items-center justify-center">
                <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded bg-red-600 text-white px-2.5 py-1 text-xs font-bold">
                    <Tag size={12} /> {isExpired ? "EXPIRED" : product.dealType}
                  </span>
                  {product.discount > 0 && !product.isPriceStale && (
                    <span className="rounded bg-emerald-600 text-white px-2.5 py-1 text-xs font-bold">
                      {product.discount}% OFF
                    </span>
                  )}
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                  <WishlistButton
                    dealId={product.id}
                    className="bg-white border border-slate-200 hover:border-red-300 text-slate-600 w-10 h-10 rounded-full flex items-center justify-center shadow-xs"
                  />
                  <CompactShareIcon title={product.title} slug={product.slug} />
                </div>

                {product.imageUrl ? (
                  <SafeImage
                    src={product.imageUrl}
                    alt={product.title}
                    fill
                    sizes="(min-width: 1024px) 38vw, 100vw"
                    className="object-contain p-4"
                    priority
                  />
                ) : (
                  <span className="text-sm text-slate-400">
                    No Image Available
                  </span>
                )}
              </div>
            </div>

            {/* Details Column */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                {product.store && (
                  <Link
                    href={`/store/${product.store.slug}`}
                    className="font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded"
                  >
                    {product.store.name}
                  </Link>
                )}
                {product.brand && (
                  <Link
                    href={`/brand/${product.brand.slug}`}
                    className="font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded"
                  >
                    {product.brand.name}
                  </Link>
                )}
                <span
                  className={`font-semibold px-2.5 py-0.5 rounded ${
                    product.inStock
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                  }`}
                >
                  {product.inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>

              <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-snug mb-3">
                {product.title}
              </h1>

              {/* Rating & Verification */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mb-4">
                {product.rating > 0 && (
                  <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1 rounded font-bold">
                    <Star size={14} className="fill-amber-400 text-amber-400" />
                    {product.rating.toFixed(1)}
                    {product.reviewCount > 0
                      ? ` (${formatNumber(product.reviewCount)} reviews)`
                      : ""}
                  </span>
                )}
                {product.lastCheckedAt && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock size={13} />
                    Verified{" "}
                    {new Date(product.lastCheckedAt).toLocaleDateString(
                      "en-IN",
                    )}
                  </span>
                )}
              </div>

              {/* Price Box */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 mb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Offer Price
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900">
                        {priceLabel}
                      </span>
                      {origLabel && (
                        <del className="text-base sm:text-lg text-slate-400">
                          {origLabel}
                        </del>
                      )}
                      {product.discount > 0 && !product.isPriceStale && (
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                          {product.discount}% OFF
                        </span>
                      )}
                    </div>
                    {totalSavings > 0 && (
                      <p className="text-xs font-semibold text-emerald-700 mt-1">
                        Total Savings: ₹{formatNumber(totalSavings)}
                      </p>
                    )}
                  </div>

                  {product.isPriceStale && (
                    <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded">
                      Price pending re-verification
                    </span>
                  )}
                </div>

                {hasFutureExpiry && (
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <CountdownTimer
                      expiresAt={product.expiresAt!}
                      variant="prominent"
                    />
                  </div>
                )}

                <div className="mt-4 flex flex-col sm:flex-row gap-3">
                  {affiliateUrl !== "#" && !isExpired ? (
                    <a
                      href={affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900 px-6 py-3.5 text-base font-extrabold shadow-xs transition-colors"
                    >
                      Buy Now on {product.store?.name || "Store"}{" "}
                      <ExternalLink size={17} />
                    </a>
                  ) : (
                    <span className="flex-1 inline-flex items-center justify-center rounded-lg bg-slate-200 text-slate-600 px-6 py-3.5 text-sm font-bold">
                      {isExpired
                        ? "Offer Expired"
                        : "Retailer Link Unavailable"}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  External affiliate redirect. Product price and stock are
                  subject to change at the merchant.
                </p>
              </div>

              {/* Share Buttons */}
              <div className="mt-auto">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Share this deal
                </p>
                <ShareDealButtons
                  title={product.title}
                  slug={product.slug}
                  priceLabel={priceLabel}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Coupons & Bank Offers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <CardOffersSection
            offerResult={bankOfferResult}
            productPrice={product.currentPrice}
            storeName={product.store?.name}
          />

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Available Store Coupons
              </h2>
              <Link
                href="/coupons"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                All Coupons →
              </Link>
            </div>
            {storeCoupons.length > 0 ? (
              <div className="space-y-3">
                {storeCoupons.map((c) => (
                  <div
                    key={c.id}
                    className="border border-dashed border-slate-300 rounded-lg p-3.5 bg-slate-50"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-emerald-700">
                        {c.discountText}
                      </span>
                      {c.code && (
                        <span className="font-mono text-xs font-bold bg-white border border-slate-300 px-2 py-0.5 rounded">
                          {c.code}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {c.title}
                    </p>
                    {c.terms && (
                      <p className="text-xs text-slate-500 mt-1">{c.terms}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No extra promo codes currently listed for this product. Check
                bank offers beside this panel for additional card savings.
              </p>
            )}
          </div>
        </div>

        {/* Price History & Alert */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <PriceHistoryChart
              dealId={product.id}
              currentPrice={product.currentPrice}
            />
          </div>
          <div>
            <PriceDropAlert
              dealId={product.id}
              currentPrice={product.currentPrice}
            />
          </div>
        </div>

        {/* Description, Highlights & Specifications */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              About This Deal
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {product.aiSummary ||
                product.description ||
                "Verified product offer listed on SmartNivad."}
            </p>
            {product.description && product.aiSummary && (
              <p className="text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                {product.description}
              </p>
            )}

            {(prosList.length > 0 || consList.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {prosList.length > 0 && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5">
                    <h3 className="text-xs font-bold uppercase text-emerald-800 mb-2 flex items-center gap-1">
                      <CheckCircle size={14} /> Highlights
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {prosList.map((pro, idx) => (
                        <li key={idx}>• {pro}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {consList.length > 0 && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 p-3.5">
                    <h3 className="text-xs font-bold uppercase text-rose-800 mb-2 flex items-center gap-1">
                      <XCircle size={14} /> Things to Note
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {consList.map((con, idx) => (
                        <li key={idx}>• {con}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-lg font-bold text-slate-900 mb-3">
              Specifications &amp; Pricing Summary
            </h2>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs sm:text-sm">
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-600 w-2/5">
                      Store
                    </th>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {product.store?.name ?? "—"}
                    </td>
                  </tr>
                  <tr>
                    <th className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-600">
                      Brand
                    </th>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {product.brand?.name ?? "—"}
                    </td>
                  </tr>
                  <tr>
                    <th className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-600">
                      Category
                    </th>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {product.category?.name ?? "—"}
                    </td>
                  </tr>
                  <tr>
                    <th className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-600">
                      Offer Price
                    </th>
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {priceLabel}
                    </td>
                  </tr>
                  {origLabel && (
                    <tr>
                      <th className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-600">
                        MRP
                      </th>
                      <td className="px-4 py-2.5 text-slate-600">
                        {origLabel}
                      </td>
                    </tr>
                  )}
                  {specsObject &&
                    Object.entries(specsObject).map(([k, v]) => (
                      <tr key={k}>
                        <th className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-600 capitalize">
                          {k}
                        </th>
                        <td className="px-4 py-2.5 text-slate-900">
                          {String(v)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Related & Similar Deals */}
        {relatedProducts.length > 0 && (
          <section className="pt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Similar &amp; Related Deals
              </h2>
              {product.category && (
                <Link
                  href={`/category/${product.category.slug}`}
                  className="text-xs sm:text-sm font-semibold text-blue-700 hover:underline"
                >
                  More in {product.category.name} →
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Bottom CTA on Mobile/Desktop */}
      {affiliateUrl !== "#" && !isExpired && (
        <div className="fixed bottom-[64px] lg:bottom-0 left-0 w-full z-40 bg-white border-t border-slate-200 px-3 py-2.5 shadow-md">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3">
            <div className="hidden sm:flex items-center gap-3 min-w-0">
              <span className="font-bold text-sm text-slate-900 truncate max-w-md">
                {product.title}
              </span>
              <span className="font-black text-base text-blue-700 shrink-0">
                {priceLabel}
              </span>
            </div>
            <a
              href={affiliateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none rounded-md bg-[#ffcc24] hover:bg-[#f2bd0c] text-slate-900 px-6 py-2.5 text-center text-sm font-extrabold"
            >
              Get Deal →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
