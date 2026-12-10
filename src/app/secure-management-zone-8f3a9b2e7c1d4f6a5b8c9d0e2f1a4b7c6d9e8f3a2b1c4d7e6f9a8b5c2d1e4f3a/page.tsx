import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  Tags,
  List,
  Ticket,
  Store,
  Users,
  MousePointerClick,
  AlertTriangle,
  Activity,
  CheckCircle,
  Clock,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard | SmartNivad",
};

const ADMIN_BASE =
  "/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a";

export default async function AdminDashboard() {
  await requireAdmin();

  const now = new Date();
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalDeals,
    activeDeals,
    expiredDeals,
    couponsCount,
    storesCount,
    categoriesCount,
    usersCount,
    totalClicksAgg,
    lastRun,
    totalChecked,
    totalUpdated,
    totalFailed,
    recentRuns,
    recentLogs,
    topDeals,
  ] = await Promise.all([
    prisma.deal.count(),
    prisma.deal.count({
      where: {
        status: "PUBLISHED",
        dealType: { not: "EXPIRED" },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    }),
    prisma.deal.count({
      where: {
        OR: [{ dealType: "EXPIRED" }, { expiresAt: { lte: now } }],
      },
    }),
    prisma.coupon.count(),
    prisma.store.count(),
    prisma.category.count(),
    prisma.user.count(),
    prisma.deal.aggregate({ _sum: { clicks: true } }),
    prisma.automationLog.findFirst({ orderBy: { checkedAt: "desc" } }),
    prisma.automationLog.count({ where: { checkedAt: { gte: last24h } } }),
    prisma.automationLog.count({
      where: { status: "PriceUpdated", checkedAt: { gte: last24h } },
    }),
    prisma.automationLog.count({
      where: {
        status: { in: ["Failed", "FailedCheck", "Error"] },
        checkedAt: { gte: last24h },
      },
    }),
    prisma.discoveryRun.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.automationLog.findMany({
      orderBy: { checkedAt: "desc" },
      take: 6,
      include: { deal: { select: { title: true } } },
    }),
    prisma.deal.findMany({
      orderBy: { clicks: "desc" },
      take: 5,
      include: { store: { select: { name: true } } },
    }),
  ]);

  const totalClicks = totalClicksAgg._sum.clicks ?? 0;
  const successRate =
    totalChecked > 0
      ? Math.round(((totalChecked - totalFailed) / totalChecked) * 100)
      : 100;

  const kpis = [
    {
      label: "Total Products",
      value: totalDeals,
      icon: <Tags className="text-blue-600" size={20} />,
      href: `${ADMIN_BASE}/deals`,
    },
    {
      label: "Active Deals",
      value: activeDeals,
      icon: <CheckCircle className="text-emerald-600" size={20} />,
      href: `${ADMIN_BASE}/deals`,
    },
    {
      label: "Expired Deals",
      value: expiredDeals,
      icon: <AlertTriangle className="text-amber-600" size={20} />,
      href: `${ADMIN_BASE}/deals`,
    },
    {
      label: "Total Coupons",
      value: couponsCount,
      icon: <Ticket className="text-purple-600" size={20} />,
      href: `${ADMIN_BASE}/coupons`,
    },
    {
      label: "Total Stores",
      value: storesCount,
      icon: <Store className="text-indigo-600" size={20} />,
      href: `${ADMIN_BASE}/stores`,
    },
    {
      label: "Categories",
      value: categoriesCount,
      icon: <List className="text-cyan-600" size={20} />,
      href: `${ADMIN_BASE}/categories`,
    },
    {
      label: "Total Users",
      value: usersCount,
      icon: <Users className="text-slate-700" size={20} />,
      href: `${ADMIN_BASE}/users`,
    },
    {
      label: "Affiliate Clicks",
      value: totalClicks,
      icon: <MousePointerClick className="text-rose-600" size={20} />,
      href: `${ADMIN_BASE}/affiliate-analytics`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Admin Overview
          </h1>
          <p className="text-sm text-gray-500">
            Live catalog metrics, affiliate clicks, and automation health.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`${ADMIN_BASE}/deals/new`}
            className="rounded-lg bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
          >
            + Add Deal
          </Link>
          <Link
            href={`${ADMIN_BASE}/automation`}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-800"
          >
            Run Automation
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpis.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3 hover:border-blue-500 transition-colors"
          >
            <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
              {stat.icon}
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">{stat.label}</p>
              <p className="text-2xl font-extrabold text-gray-900">
                {stat.value.toLocaleString("en-IN")}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Popular Products & Import Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-900">
              Popular Products by Affiliate Clicks
            </h2>
            <Link
              href={`${ADMIN_BASE}/affiliate-analytics`}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Full Report →
            </Link>
          </div>
          {topDeals.length > 0 ? (
            <div className="space-y-2.5">
              {topDeals.map((deal) => (
                <div
                  key={deal.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {deal.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {deal.store?.name} · ₹
                      {deal.currentPrice.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-blue-700 shrink-0">
                    {deal.clicks} clicks
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No deal click data yet.</p>
          )}
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-900">
              Recent Import &amp; Discovery Runs
            </h2>
            <Link
              href={`${ADMIN_BASE}/automation`}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Automation Console →
            </Link>
          </div>
          {recentRuns.length > 0 ? (
            <div className="space-y-2.5">
              {recentRuns.map((run) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100 text-xs"
                >
                  <div>
                    <p className="font-bold text-gray-900">
                      {run.provider} {run.keyword ? `— ${run.keyword}` : ""}
                    </p>
                    <p className="text-gray-500">
                      Found {run.foundCount} · Created {run.createdCount} ·
                      Updated {run.updatedCount} · Rejected {run.rejectedCount}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-bold ${
                      run.status === "SUCCESS"
                        ? "bg-emerald-100 text-emerald-700"
                        : run.status === "PARTIAL"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {run.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              No discovery runs recorded yet.
            </p>
          )}
        </section>
      </div>

      {/* Automation Engine (24h) */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Activity size={18} className="text-blue-600" /> Price Monitor
          Activity (24h)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Clock size={13} /> Last Check
            </p>
            <p className="text-base font-bold text-gray-900 mt-1">
              {lastRun
                ? new Date(lastRun.checkedAt).toLocaleString("en-IN")
                : "Never"}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">Checked (24h)</p>
            <p className="text-xl font-bold text-gray-900 mt-1">
              {totalChecked}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">Prices Updated</p>
            <p className="text-xl font-bold text-emerald-600 mt-1">
              {totalUpdated}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500">Failures / Success Rate</p>
            <p className="text-xl font-bold text-gray-900 mt-1">
              {totalFailed}{" "}
              <span className="text-xs font-semibold text-gray-500">
                ({successRate}%)
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="font-bold text-sm text-gray-900 mb-3">
            Recent Automation Logs
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Store</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentLogs.length > 0 ? (
                  recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-3">
                        {new Date(log.checkedAt).toLocaleTimeString("en-IN")}
                      </td>
                      <td className="py-2.5 px-3 font-medium max-w-[220px] truncate">
                        {log.deal.title}
                      </td>
                      <td className="py-2.5 px-3">{log.store}</td>
                      <td className="py-2.5 px-3 font-semibold">
                        {log.status}
                      </td>
                      <td className="py-2.5 px-3 text-gray-500">
                        {log.duration?.toFixed(2)}s
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-gray-500">
                      No logs recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
