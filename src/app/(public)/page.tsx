import { MarketplaceHome } from "@/components/sections/MarketplaceHome";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "SmartNivad — Latest Shopping Deals, Offers & Verified Coupons",
  description:
    "Discover verified online shopping deals, track price history, compare discounts and grab promo codes from top Indian stores on SmartNivad.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <MarketplaceHome />;
}
