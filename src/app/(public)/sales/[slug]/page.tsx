import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Store as StoreIcon } from "lucide-react";
import { getSaleEventBySlug, getDealsByStore } from "@/lib/data";
import { ProductCard } from "@/components/sections/ProductCard";
import { CountdownTimer } from "@/components/ui/CountdownTimer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getSaleEventBySlug(slug);
  if (!event) return { title: "Sale Event Not Found" };
  return {
    title: event.seoTitle || `${event.title} — Deals & Offers | SmartNivad`,
    description:
      event.seoDesc ||
      event.description ||
      `Explore deals and offers during ${event.title} on SmartNivad.`,
    alternates: { canonical: `/sales/${event.slug}` },
  };
}

export default async function SaleEventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getSaleEventBySlug(slug);
  if (!event) notFound();

  const fallbackStoreDeals =
    event.deals.length === 0 && event.storeId
      ? await getDealsByStore(event.storeId, 24)
      : [];
  const deals = event.deals.length > 0 ? event.deals : fallbackStoreDeals;
  const now = Date.now();
  const isLive =
    new Date(event.startDate).getTime() <= now &&
    new Date(event.endDate).getTime() >= now;

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto">
        <nav
          aria-label="Breadcrumb"
          className="flex gap-2 text-xs text-slate-500 mb-3"
        >
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <Link href="/sales" className="hover:text-blue-700">
            Sale Events
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-700">{event.title}</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
            <span
              className={`px-2.5 py-0.5 rounded font-bold border ${
                isLive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {isLive ? "LIVE SALE" : "SALE EVENT"}
            </span>
            {event.store && (
              <Link
                href={`/store/${event.store.slug}`}
                className="inline-flex items-center gap-1 font-bold text-blue-700"
              >
                <StoreIcon size={13} /> {event.store.name}
              </Link>
            )}
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Calendar size={13} />
              {new Date(event.startDate).toLocaleDateString("en-IN")} –{" "}
              {new Date(event.endDate).toLocaleDateString("en-IN")}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            {event.title}
          </h1>
          {event.description && (
            <p className="text-sm text-slate-600 max-w-3xl mb-4">
              {event.description}
            </p>
          )}
          {new Date(event.endDate).getTime() > now && (
            <div className="max-w-sm">
              <CountdownTimer expiresAt={event.endDate} variant="prominent" />
            </div>
          )}
        </div>

        <h2 className="text-lg font-extrabold text-slate-900 mb-3">
          Featured Sale Deals ({deals.length})
        </h2>
        {deals.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {deals.map((deal) => (
              <ProductCard key={deal.id} product={deal} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            No deals linked to this sale event yet. Check{" "}
            <Link
              href="/deals"
              className="text-blue-700 font-semibold underline"
            >
              All Deals
            </Link>{" "}
            for live offers.
          </div>
        )}
      </div>
    </div>
  );
}
