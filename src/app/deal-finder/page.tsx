import Link from "next/link";
import { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCategories, getStores, getBrands } from "@/lib/data";
import { SafeImage } from "@/components/ui/SafeImage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deal Finder", description: "Find SmartNivad offers by keyword, retailer, price, discount and rating.", alternates: { canonical: "/deal-finder" } };
type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => typeof value === "string" ? value : "";
const num = (value: string, cap: number) => value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.min(Number(value), cap) : undefined;
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const PAGE_SIZE = 24;
const inputClass = "w-full rounded border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900";

export default async function DealFinder({searchParams}: {searchParams: Promise<Params>}) {
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 150);
  const category = one(params.category), store = one(params.store), brand = one(params.brand);
  const low = num(one(params.minPrice), 100000000), high = num(one(params.maxPrice), 100000000);
  const minOff = num(one(params.minDiscount), 100), maxOff = num(one(params.maxDiscount), 100);
  const rating = num(one(params.rating), 5);
  const sort = one(params.sort) || "latest";
  const page = Math.max(1, Math.min(10000, Math.floor(num(one(params.page), 10000) ?? 1)));
  const invalid = (low !== undefined && high !== undefined && low > high) || (minOff !== undefined && maxOff !== undefined && minOff > maxOff);
  const where: Prisma.DealWhereInput = {
    status: PublishStatus.PUBLISHED,
    inStock: true,
    AND: [
      { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      ...(q ? [{ OR: [
        { title: { contains: q, mode: "insensitive" as const } },
        { brand: { is: { name: { contains: q, mode: "insensitive" as const } } } },
        { category: { is: { name: { contains: q, mode: "insensitive" as const } } } },
        { store: { is: { name: { contains: q, mode: "insensitive" as const } } } },
      ] }] : []),
    ],
    ...(category ? { category: { is: { slug: category } } } : {}),
    ...(store ? { store: { is: { slug: store } } } : {}),
    ...(brand ? { brand: { is: { slug: brand } } } : {}),
    ...(low !== undefined || high !== undefined ? { currentPrice: { gte: low, lte: high } } : {}),
    ...(minOff !== undefined || maxOff !== undefined ? { discount: { gte: minOff === undefined ? undefined : Math.ceil(minOff), lte: maxOff === undefined ? undefined : Math.floor(maxOff) } } : {}),
    ...(rating !== undefined ? { rating: { gte: rating } } : {}),
  };
  const orderBy: Prisma.DealOrderByWithRelationInput[] =
    sort === "discount" ? [{discount:"desc"},{createdAt:"desc"},{id:"desc"}] :
    sort === "price-low" ? [{currentPrice:"asc"},{id:"asc"}] :
    sort === "price-high" ? [{currentPrice:"desc"},{id:"desc"}] :
    sort === "rating" ? [{rating:"desc"},{id:"desc"}] :
    [{createdAt:"desc"},{id:"desc"}];
  const [categories, stores, brands] = await Promise.all([getCategories(),getStores(),getBrands()]);
  const result = invalid ? null : await prisma.$transaction([
    prisma.deal.count({where}),
    prisma.deal.findMany({where, orderBy, skip:(page-1)*PAGE_SIZE, take:PAGE_SIZE, select:{id:true,slug:true,title:true,imageUrl:true,currentPrice:true,originalPrice:true,discount:true,isPriceStale:true,store:{select:{name:true}}}})
  ]).catch(()=>null);
  const total = result?.[0] ?? 0, deals = result?.[1] ?? [];
  const pageUrl = (p:number) => {const next = new URLSearchParams(); for(const [k,v] of Object.entries(params)) if(k !== "page" && typeof v === "string" && v) next.set(k,v); next.set("page",String(p)); return "/deal-finder?"+next.toString();};
  return (
    <main className="bg-slate-50 min-h-screen px-3 sm:px-5 py-8 text-slate-900">
      <div className="max-w-7xl mx-auto">
        <div className="flex gap-2 text-sm text-slate-500 mb-4"><Link href="/">Home</Link><span>/</span><span>Deal Finder</span></div>
        <h1 className="text-3xl font-bold mb-2">SmartNivad Deal Finder</h1>
        <p className="text-sm text-slate-600 mb-5">Search all eligible published deals in the SmartNivad catalog.</p>
        <form action="/deal-finder" method="get" className="bg-white rounded-lg border border-slate-200 p-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="sm:col-span-2 text-sm font-semibold">Keyword<input name="q" defaultValue={q} className={inputClass} placeholder="Product, brand, category or store"/></label>
          <label className="text-sm font-semibold">Category<select name="category" defaultValue={category} className={inputClass}><option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.slug}>{c.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Store<select name="store" defaultValue={store} className={inputClass}><option value="">All stores</option>{stores.map(s=><option key={s.id} value={s.slug}>{s.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Brand<select name="brand" defaultValue={brand} className={inputClass}><option value="">All brands</option>{brands.map(b=><option key={b.id} value={b.slug}>{b.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Min. price (₹)<input type="number" name="minPrice" min="0" step="1" max="100000000" defaultValue={low} className={inputClass}/></label>
          <label className="text-sm font-semibold">Max. price (₹)<input type="number" name="maxPrice" min="0" step="1" max="100000000" defaultValue={high} className={inputClass}/></label>
          <label className="text-sm font-semibold">Min. discount (%)<input type="number" name="minDiscount" min="0" max="100" defaultValue={minOff} className={inputClass}/></label>
          <label className="text-sm font-semibold">Max. discount (%)<input type="number" name="maxDiscount" min="0" max="100" defaultValue={maxOff} className={inputClass}/></label>
          <label className="text-sm font-semibold">Minimum rating<select name="rating" defaultValue={rating ?? ""} className={inputClass}><option value="">Any rating</option>{[3,4,4.5,5].map(n=><option key={n} value={n}>{n}+ stars</option>)}</select></label>
          <label className="text-sm font-semibold">Sort by<select name="sort" defaultValue={sort} className={inputClass}><option value="latest">Latest</option><option value="discount">Highest discount</option><option value="price-low">Lowest price</option><option value="price-high">Highest price</option><option value="rating">Highest rating</option></select></label>
          <div className="flex gap-3 items-end"><button className="bg-blue-700 rounded px-4 py-2.5 text-sm text-white font-bold flex-1">Find Deals</button><Link href="/deal-finder" className="text-sm text-blue-700 py-2.5">Reset</Link></div>
        </form>
        <div className="mt-6 mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Search Results</h2><span className="text-sm text-slate-500">{total.toLocaleString("en-IN")} matches</span></div>
        {invalid ? <p role="alert" className="bg-white p-5 rounded border">Minimum values must not exceed maximum values.</p> : !result ? <p role="alert" className="bg-white p-5 rounded border">The catalog is temporarily unavailable. Try again later.</p> : !deals.length ? <p className="bg-white p-5 rounded border">No offers on this page. Try changing filters or returning to page 1.</p> : <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">{deals.map(d=><article key={d.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <Link href={"/product/"+d.slug} className="block aspect-[4/3] relative">{d.imageUrl && <SafeImage src={d.imageUrl} alt={d.title} fill sizes="(max-width: 640px) 50vw, 250px" className="object-contain p-3"/>}{d.discount>0 && <span className="absolute left-2 top-2 rounded bg-red-600 text-white text-xs font-bold px-2 py-1">{d.discount}% OFF</span>}</Link>
          <div className="p-3 flex-1 flex flex-col"><p className="text-xs text-blue-700 mb-1">{d.store.name}</p><Link href={"/product/"+d.slug} className="font-semibold text-sm line-clamp-2">{d.title}</Link><div className="mt-auto pt-3 flex gap-2 flex-wrap items-center"><strong>{money(d.currentPrice)}</strong>{d.originalPrice>d.currentPrice && <del className="text-xs text-slate-500">{money(d.originalPrice)}</del>}</div>{d.isPriceStale && <p className="text-xs text-amber-700">Price needs rechecking</p>}<Link href={"/product/"+d.slug} className="block text-center mt-3 bg-amber-400 rounded py-2 text-sm font-bold">View deal</Link></div>
        </article>)}</div>}
        {result && total > 0 && <nav aria-label="Result pages" className="flex justify-center items-center gap-4 mt-6 text-sm">{page>1 && <Link className="text-blue-700 font-bold" href={pageUrl(page-1)}>Previous</Link>}<span>Page {page} of {Math.ceil(total/PAGE_SIZE)}</span>{page*PAGE_SIZE<total && <Link className="text-blue-700 font-bold" href={pageUrl(page+1)}>Next</Link>}</nav>}
        <p className="mt-7 text-xs text-slate-500">Prices and availability may change. Confirm the final offer at the retailer.</p>
      </div>
    </main>
  );
}
