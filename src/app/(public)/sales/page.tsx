import Link from "next/link";
import { Calendar, Store as StoreIcon } from "lucide-react";
import { getSaleEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sale Events & Upcoming Shopping Festivals | SmartNivad",
  description:
    "Track live and upcoming online shopping sale events across Amazon, Flipkart, Myntra, AJIO, Croma and more.",
  alternates: { canonical: "/sales" },
};

export default async function SalesIndexPage() {
  const events = await getSaleEvents(40);
  const now = Date.now();

  const liveEvents = events.filter(
    (e) =>
      new Date(e.startDate).getTime() <= now &&
      new Date(e.endDate).getTime() >= now,
  );
  const upcomingEvents = events.filter(
    (e) => new Date(e.startDate).getTime() > now,
  );
  const pastEvents = events.filter((e) => new Date(e.endDate).getTime() < now);

  const renderSection = (
    title: string,
    list: typeof events,
    badge: string,
    badgeCls: string,
  ) =>
    list.length > 0 && (
      <section className="mb-6">
        <h2 className="text-lg font-extrabold text-slate-900 mb-3">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((ev) => (
            <Link
              key={ev.id}
              href={`/sales/${ev.slug}`}
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded border ${badgeCls}`}
                  >
                    {badge}
                  </span>
                  {ev.store && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                      <StoreIcon size={12} /> {ev.store.name}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  {ev.title}
                </h3>
                {ev.description && (
                  <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                    {ev.description}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} />
                  {new Date(ev.startDate).toLocaleDateString("en-IN")} –{" "}
                  {new Date(ev.endDate).toLocaleDateString("en-IN")}
                </span>
                <span className="font-bold text-blue-700">
                  {ev._count.deals} Deals →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    );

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
          <span className="font-semibold text-slate-700">Sale Events</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Online Shopping Sale Events
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Stay ahead of major retail sales, festive discounts and bank-offer
            festivals.
          </p>
        </div>

        {renderSection(
          "Live Sale Events",
          liveEvents,
          "LIVE NOW",
          "bg-emerald-50 text-emerald-700 border-emerald-200",
        )}
        {renderSection(
          "Upcoming Sale Events",
          upcomingEvents,
          "UPCOMING",
          "bg-amber-50 text-amber-800 border-amber-200",
        )}
        {renderSection(
          "Past Sale Events",
          pastEvents,
          "ENDED",
          "bg-slate-100 text-slate-600 border-slate-200",
        )}

        {events.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              No sale events scheduled right now
            </h2>
            <p className="text-sm text-slate-500 mb-4">
              Explore live deals and coupons across all stores in the meantime.
            </p>
            <Link
              href="/deals"
              className="inline-block rounded-md bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
            >
              Browse All Deals
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
