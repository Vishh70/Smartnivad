import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  createAffiliateLinkAction,
  toggleAffiliateLinkAction,
  deleteAffiliateLinkAction,
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Affiliate Management & Click Analytics | Admin",
};

export default async function AdminAffiliateAnalyticsPage() {
  await requireAdmin();

  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [
    stores,
    affiliateLinks,
    dailyClicks,
    monthlyClicks,
    totalClickEvents,
    topProducts,
    dealsByStore,
  ] = await Promise.all([
    prisma.store.findMany({ orderBy: { name: "asc" } }),
    prisma.affiliateLink.findMany({
      include: { store: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.dealClick.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.dealClick.count({ where: { createdAt: { gte: monthAgo } } }),
    prisma.dealClick.count(),
    prisma.deal.findMany({
      orderBy: { clicks: "desc" },
      take: 15,
      include: { store: true },
    }),
    prisma.deal.groupBy({
      by: ["storeId"],
      _sum: { clicks: true },
      _count: { id: true },
    }),
  ]);

  const storeMap = new Map(stores.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Affiliate Management &amp; Click Analytics
        </h1>
        <p className="text-sm text-gray-500">
          Configure store tracking parameters and inspect daily, monthly,
          store-wise and product-wise click metrics.
        </p>
      </div>

      {/* Click Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase">
            Clicks (Last 24h)
          </p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">
            {dailyClicks.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase">
            Clicks (Last 30 Days)
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {monthlyClicks.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase">
            Tracked Click Events (All-Time)
          </p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">
            {totalClickEvents.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Affiliate Tracking Config Form */}
      <form
        action={createAffiliateLinkAction}
        className="bg-white border border-gray-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <h2 className="sm:col-span-2 lg:col-span-3 text-base font-bold text-gray-900">
          Add Store Affiliate Tracking Configuration
        </h2>
        <select
          name="storeId"
          required
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Select Store *</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          name="name"
          required
          placeholder="Config name (e.g. Amazon Associates IN)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          name="baseUrl"
          type="url"
          required
          placeholder="https://www.amazon.in"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          name="trackingParam"
          required
          placeholder="Tracking param (e.g. tag, affid)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
        />
        <input
          name="trackingId"
          required
          placeholder="Tracking ID (e.g. smartnivad-21)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
        />
        <div className="flex gap-2">
          <input
            name="notes"
            placeholder="Optional notes"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#0f2942] hover:bg-[#173b5e] text-white px-4 py-2 text-sm font-bold shrink-0"
          >
            Save
          </button>
        </div>
      </form>

      {/* Configured Affiliate Links */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-100 font-bold text-sm text-gray-900">
          Retailer Affiliate Configurations ({affiliateLinks.length})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
            <tr>
              <th className="py-2.5 px-4">Store</th>
              <th className="py-2.5 px-4">Name</th>
              <th className="py-2.5 px-4">Parameter</th>
              <th className="py-2.5 px-4">Tracking ID</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {affiliateLinks.map((cfg) => (
              <tr key={cfg.id}>
                <td className="py-2.5 px-4 font-semibold">{cfg.store.name}</td>
                <td className="py-2.5 px-4">{cfg.name}</td>
                <td className="py-2.5 px-4 font-mono text-xs">
                  {cfg.trackingParam}
                </td>
                <td className="py-2.5 px-4 font-mono text-xs">
                  {cfg.trackingId}
                </td>
                <td className="py-2.5 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      cfg.isActive
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {cfg.isActive ? "Active" : "Paused"}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-right space-x-2">
                  <form
                    action={toggleAffiliateLinkAction.bind(null, cfg.id)}
                    className="inline"
                  >
                    <button
                      type="submit"
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      {cfg.isActive ? "Pause" : "Activate"}
                    </button>
                  </form>
                  <form
                    action={deleteAffiliateLinkAction.bind(null, cfg.id)}
                    className="inline"
                  >
                    <button
                      type="submit"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {affiliateLinks.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-gray-500">
                  No custom affiliate link overrides configured. Default
                  environment tags are active.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Store-wise & Product-wise Click Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-gray-900 mb-3">
            Store-wise Click Performance
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="py-2 px-3">Store</th>
                <th className="py-2 px-3">Deals</th>
                <th className="py-2 px-3 text-right">Total Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dealsByStore.map((row) => (
                <tr key={row.storeId}>
                  <td className="py-2 px-3 font-semibold">
                    {storeMap.get(row.storeId) || row.storeId}
                  </td>
                  <td className="py-2 px-3">{row._count.id}</td>
                  <td className="py-2 px-3 text-right font-bold text-blue-700">
                    {(row._sum.clicks ?? 0).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-gray-900 mb-3">
            Top Products by Affiliate Clicks
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="py-2 px-3">Product</th>
                <th className="py-2 px-3">Store</th>
                <th className="py-2 px-3 text-right">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {topProducts.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 px-3 font-medium max-w-[200px] truncate">
                    {p.title}
                  </td>
                  <td className="py-2 px-3">{p.store.name}</td>
                  <td className="py-2 px-3 text-right font-bold text-emerald-700">
                    {p.clicks.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
