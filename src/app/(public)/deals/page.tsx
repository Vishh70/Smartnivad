import { getCategories, getStores, getBrands, queryDeals } from "@/lib/data";
import { DealsPageView } from "@/components/sections/DealsPageView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "All Deals — Live, Hot & Flash Shopping Offers | SmartNivad",
  description:
    "Browse verified deals across categories and stores with real-time sorting and pagination.",
  alternates: { canonical: "/deals" },
};

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 150);
  const typeParam = one(params.type).toUpperCase();
  const dealType =
    typeParam === "LIVE" || typeParam === "HOT" || typeParam === "FLASH"
      ? typeParam
      : "";
  const category = one(params.category);
  const store = one(params.store);
  const brand = one(params.brand);
  const sortRaw = one(params.sort) || "latest";
  const sort =
    sortRaw === "discount" ||
    sortRaw === "price-low" ||
    sortRaw === "price-high" ||
    sortRaw === "rating" ||
    sortRaw === "popular"
      ? sortRaw
      : "latest";
  const page = Math.max(1, Number(one(params.page)) || 1);

  const [categories, stores, brands, result] = await Promise.all([
    getCategories(),
    getStores(),
    getBrands(),
    queryDeals({
      q,
      dealType,
      category,
      store,
      brand,
      sort,
      page,
      pageSize: 24,
    }),
  ]);

  const buildUrl = (overrides: Record<string, string>) => {
    const sp = new URLSearchParams();
    const merged: Record<string, string> = {
      q,
      type: dealType,
      category,
      store,
      brand,
      sort,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v) sp.set(k, v);
    }
    const qs = sp.toString();
    return qs ? `/deals?${qs}` : "/deals";
  };

  const tabItems = [
    { key: "", label: "All Deals" },
    { key: "LIVE", label: "Live Deals" },
    { key: "HOT", label: "Hot Deals" },
    { key: "FLASH", label: "Flash Deals" },
  ];

  const pageTitle =
    dealType === "HOT"
      ? "Hot Deals"
      : dealType === "LIVE"
        ? "Live Deals"
        : dealType === "FLASH"
          ? "Flash Deals"
          : "All Deals";

  return (
    <DealsPageView
      q={q}
      dealType={dealType}
      category={category}
      store={store}
      brand={brand}
      sort={sort}
      pageTitle={pageTitle}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      items={result.items}
      categories={categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
      }))}
      stores={stores.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
      }))}
      brands={brands.map((b) => ({
        id: b.id,
        slug: b.slug,
        name: b.name,
      }))}
      tabLinks={tabItems.map((t) => ({
        key: t.key,
        label: t.label,
        href: buildUrl({ type: t.key, page: "1" }),
      }))}
      prevUrl={
        result.page > 1 ? buildUrl({ page: String(result.page - 1) }) : null
      }
      nextUrl={
        result.page < result.totalPages
          ? buildUrl({ page: String(result.page + 1) })
          : null
      }
    />
  );
}
