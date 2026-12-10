import { MarketplaceHome } from "@/components/sections/MarketplaceHome";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Marketplace | SmartNivad",
  alternates: { canonical: "/" },
};

export default function MarketplacePage() {
  return <MarketplaceHome />;
}
