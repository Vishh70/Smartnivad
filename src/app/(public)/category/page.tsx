import { getCategoriesWithHierarchy } from "@/lib/data";
import { CategoryIndexView } from "@/components/sections/CategoryIndexView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop by Category & Subcategory | SmartNivad",
  description:
    "Browse deals, discounts and coupons organized by product categories and subcategories.",
  alternates: { canonical: "/category" },
};

export default async function CategoryIndexPage() {
  const allCategories = await getCategoriesWithHierarchy();
  const parents = allCategories
    .filter((c) => !c.parentId)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      dealCount: c._count.deals,
      subcategories: c.subcategories.map((sub) => ({
        id: sub.id,
        slug: sub.slug,
        name: sub.name,
      })),
    }));

  return <CategoryIndexView parents={parents} />;
}
