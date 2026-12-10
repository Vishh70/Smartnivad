import Link from "next/link";
import { getCategories } from "@/lib/data";
export const dynamic = "force-dynamic";
export const metadata = {title:"Shop by Category",description:"Find shopping offers by category.",alternates:{canonical:"/category"}};
export default async function CategoryIndex(){
 const categories=await getCategories();
 return <div className="pt-24 pb-16 px-4 max-w-7xl mx-auto">
 <h1 className="text-3xl font-bold mb-2">Shop by Category</h1>
 <p className="text-slate-600 mb-6">Explore deals and coupons by product category.</p>
 {categories.length ? <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">{categories.map(c=><Link key={c.id} href={"/category/"+c.slug} className="bg-white rounded-lg p-5 border border-slate-200 hover:border-blue-500 font-semibold">{c.name}<span className="block text-xs text-blue-700 mt-2">Browse offers →</span></Link>)}</div>:<p>No categories available yet.</p>}
 <Link href="/deal-finder" className="inline-block mt-6 text-blue-700 font-semibold">Advanced Deal Finder →</Link>
 </div>;
}
