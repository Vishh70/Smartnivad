import Link from "next/link";

export const metadata = {
  title: "About SmartNivad — Verified Shopping Deals & Price Tracking",
  description:
    "SmartNivad helps shoppers discover verified deals, track price history, and find working promo codes across Indian retailers.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-8 text-slate-900">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
            About SmartNivad
          </h1>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            SmartNivad is an independent online shopping deals, coupons, and
            price-tracking discovery platform built to help shoppers separate
            genuine discounts from inflated list prices.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Deal Discovery",
              desc: "We aggregate authorized merchant offers and curated discounts across electronics, fashion, home, and daily essentials.",
            },
            {
              title: "Price History & Alerts",
              desc: "Track historical price points on product pages and set target-price alerts so you buy at the right moment.",
            },
            {
              title: "Direct Merchant Checkout",
              desc: "Every deal redirects directly to the verified retailer. SmartNivad never intercepts your checkout or payment details.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white border border-slate-200 rounded-lg p-5"
            >
              <h2 className="text-base font-bold text-slate-900 mb-2">
                {item.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-5">
          <h2 className="text-sm font-bold text-amber-900 mb-1.5">
            Affiliate Transparency
          </h2>
          <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
            SmartNivad participates in affiliate programs including Amazon
            Associates and Flipkart Affiliate. Qualifying purchases made via
            outbound links may earn us a commission at no extra cost to you.{" "}
            <Link href="/affiliate-disclosure" className="underline font-bold">
              Read full disclosure
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
