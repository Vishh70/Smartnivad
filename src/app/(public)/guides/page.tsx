import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ContentStatus, ContentType } from "@prisma/client";
import { getBlogPosts } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Buying Guides & Shopping Advice | SmartNivad",
  description:
    "In-depth buying guides and product comparisons to help you pick the right product at the best price.",
  alternates: { canonical: "/guides" },
};

export default async function GuidesIndexPage() {
  let guides: Array<{
    id: string;
    slug: string;
    title: string;
    seoDesc: string | null;
    updatedAt: Date;
  }> = [];
  try {
    guides = await prisma.content.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        type: { in: [ContentType.GUIDE, ContentType.LISTICLE] },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        seoDesc: true,
        updatedAt: true,
      },
    });
  } catch {
    guides = [];
  }

  const blogGuides = await getBlogPosts(12);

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
          <span className="font-semibold text-slate-700">Buying Guides</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Buying Guides &amp; Roundups
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Practical buyer checklists, category guides, and spec breakdowns
            before you buy.
          </p>
        </div>

        {guides.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {guides.map((g) => (
              <Link
                key={g.id}
                href={`/guides/${g.slug}`}
                className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors"
              >
                <span className="text-[11px] font-bold text-blue-700 uppercase">
                  Buying Guide
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-1 mb-2">
                  {g.title}
                </h2>
                {g.seoDesc && (
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {g.seoDesc}
                  </p>
                )}
                <span className="inline-block text-xs font-bold text-blue-700 mt-3">
                  Read Guide →
                </span>
              </Link>
            ))}
          </div>
        )}

        {blogGuides.length > 0 && (
          <section>
            <h2 className="text-lg font-extrabold text-slate-900 mb-3">
              Editorial Articles &amp; Tips
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {blogGuides.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors"
                >
                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    {post.title}
                  </h3>
                  {post.excerpt && (
                    <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                      {post.excerpt}
                    </p>
                  )}
                  <span className="text-xs font-bold text-blue-700">
                    Read Article →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {guides.length === 0 && blogGuides.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-sm text-slate-500">
            No buying guides published yet. Check{" "}
            <Link
              href="/deal-finder"
              className="text-blue-700 font-semibold underline"
            >
              Deal Finder
            </Link>{" "}
            for live offers.
          </div>
        )}
      </div>
    </div>
  );
}
