import {
  getCategoriesWithHierarchy,
  getStores,
  getBrands,
  queryDeals,
} from "@/lib/data";
import { DealFinderView } from "@/components/sections/DealFinderView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Deal Finder — Filter Deals by Discount, Price & Store | SmartNivad",
  description:
    "Search all eligible published deals across SmartNivad by keyword, category, subcategory, store, brand, price, discount, rating and popularity.",
  alternates: { canonical: "/deal-finder" },
};

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" ? value : "");
const num = (value: string, cap: number) =>
  value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0
    ? Math.min(Number(value), cap)
    : undefined;

export default async function DealFinderPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 150);
  const category = one(params.category);
  const subcategory = one(params.subcategory);
  const store = one(params.store);
  const brand = one(params.brand);
  const low = num(one(params.minPrice), 100000000);
  const high = num(one(params.maxPrice), 100000000);
  const minOff = num(one(params.minDiscount), 100);
  const maxOff = num(one(params.maxDiscount), 100);
  const rating = num(one(params.rating), 5);
  const minReviews = num(one(params.minReviews), 1000000);
  const prime = one(params.prime) === "true" || one(params.prime) === "1";
  const availability = one(params.availability) === "all" ? "all" : "in-stock";
  const sortRaw = one(params.sort) || "latest";
  const sort =
    sortRaw === "discount" ||
    sortRaw === "price-low" ||
    sortRaw === "price-high" ||
    sortRaw === "rating" ||
    sortRaw === "popular"
      ? sortRaw
      : "latest";
  const page = Math.max(
    1,
    Math.min(10000, Math.floor(num(one(params.page), 10000) ?? 1)),
  );

  const invalid =
    (low !== undefined && high !== undefined && low > high) ||
    (minOff !== undefined && maxOff !== undefined && minOff > maxOff);

  const [allCategories, stores, brands] = await Promise.all([
    getCategoriesWithHierarchy(),
    getStores(),
    getBrands(),
  ]);

  const parentCategories = allCategories
    .filter((c) => !c.parentId)
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name }));
  const subcategories = allCategories
    .filter((c) => !!c.parentId)
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name }));

  const result = invalid
    ? null
    : await queryDeals({
        q,
        category,
        subcategory,
        store,
        brand,
        minPrice: low,
        maxPrice: high,
        minDiscount: minOff,
        maxDiscount: maxOff,
        rating,
        minReviews,
        isPrime: prime,
        availability,
        sort,
        page,
        pageSize: 24,
      });

  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 1;
  const deals = result?.items ?? [];

  const pageUrl = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (k !== "page" && typeof v === "string" && v) next.set(k, v);
    }
    next.set("page", String(p));
    return "/deal-finder?" + next.toString();
  };

  return (
    <DealFinderView
      q={q}
      category={category}
      subcategory={subcategory}
      store={store}
      brand={brand}
      low={low}
      high={high}
      minOff={minOff}
      maxOff={maxOff}
      rating={rating}
      minReviews={minReviews}
      prime={prime}
      availability={availability}
      sort={sort}
      page={page}
      invalid={invalid}
      resultOk={Boolean(result && result.ok)}
      total={total}
      totalPages={totalPages}
      deals={deals}
      parentCategories={parentCategories}
      subcategories={subcategories}
      stores={stores.map((s) => ({ id: s.id, slug: s.slug, name: s.name }))}
      brands={brands.map((b) => ({ id: b.id, slug: b.slug, name: b.name }))}
      prevUrl={page > 1 ? pageUrl(page - 1) : null}
      nextUrl={page < totalPages ? pageUrl(page + 1) : null}
    />
  );
}
