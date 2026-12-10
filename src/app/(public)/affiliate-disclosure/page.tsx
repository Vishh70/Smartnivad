import Link from "next/link";

export const metadata = {
  title: "Affiliate Disclosure | SmartNivad",
  description:
    "How SmartNivad earns affiliate commissions from merchant links without affecting user pricing.",
  alternates: { canonical: "/affiliate-disclosure" },
};

export default function AffiliateDisclosurePage() {
  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-8 text-slate-900">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Affiliate Disclosure
        </h1>
        <p className="text-sm text-slate-700 leading-relaxed">
          SmartNivad participates in affiliate marketing programs, including the
          Amazon Associates Program, Flipkart Affiliate, and partner merchant
          networks. This means that when you click outbound retailer links on
          SmartNivad (such as <code>/go/...</code>) and make a qualifying
          purchase, SmartNivad may earn a referral commission at no additional
          cost to you.
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">
          We do not process payments, store payment cards, or fulfill orders.
          All purchases take place directly on the merchant&apos;s official
          website under their terms of service, pricing, and return policies.
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">
          Product prices, discounts, coupon validity, and availability are
          subject to change by the retailer at any time. Always verify the final
          checkout price on the merchant site before placing your order.
        </p>
        <div className="pt-2">
          <Link
            href="/deal-finder"
            className="text-sm font-bold text-blue-700 hover:underline"
          >
            Explore Verified Deals →
          </Link>
        </div>
      </div>
    </div>
  );
}
