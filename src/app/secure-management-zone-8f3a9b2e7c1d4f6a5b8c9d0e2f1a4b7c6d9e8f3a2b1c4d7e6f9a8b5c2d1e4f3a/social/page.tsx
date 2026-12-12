import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getSocialMinDiscount } from "@/lib/social/worker";
import {
  updateSocialSettingsAction,
  enqueueDealSocialAction,
  runSocialWorkerNowAction,
  retrySocialJobAction,
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Social & Notification Automation | Admin",
};

export default async function AdminSocialPage() {
  await requireAdmin();

  const [queue, logs, deals, minDiscount] = await Promise.all([
    prisma.socialPostQueue.findMany({
      include: { deal: { select: { title: true, discount: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.socialLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.deal.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: { id: true, title: true, discount: true },
    }),
    getSocialMinDiscount(),
  ]);

  const telegramConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID,
  );
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.WHATSAPP_RECIPIENT_ID,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Social &amp; Notification Automation
          </h1>
          <p className="text-sm text-gray-500">
            Configure minimum discount thresholds, approve deals for sharing,
            and inspect delivery logs.
          </p>
        </div>
        <form action={runSocialWorkerNowAction}>
          <button
            type="submit"
            className="rounded-lg bg-[#0f2942] hover:bg-[#173b5e] text-white px-4 py-2 text-xs font-bold"
          >
            Process Pending Queue Now
          </button>
        </form>
      </div>

      {/* Channel Configuration Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-gray-900">
              Telegram Channel
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded ${
                telegramConfigured
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {telegramConfigured ? "Configured" : "Credentials Required"}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Env: <code>TELEGRAM_BOT_TOKEN</code> &amp;{" "}
            <code>TELEGRAM_CHANNEL_ID</code>
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-gray-900">
              WhatsApp Business Cloud API
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded ${
                whatsappConfigured
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {whatsappConfigured ? "Configured" : "Credentials Required"}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Env: <code>WHATSAPP_CLOUD_TOKEN</code>,{" "}
            <code>WHATSAPP_PHONE_NUMBER_ID</code>,{" "}
            <code>WHATSAPP_RECIPIENT_ID</code>
          </p>
        </div>
      </div>

      {/* Controls: Min Discount + Enqueue Deal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          action={updateSocialSettingsAction}
          className="bg-white border border-gray-200 rounded-xl p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-gray-900">
            Publishing Guardrails
          </h2>
          <label className="block text-xs font-bold text-gray-700">
            Minimum Discount (%) Required for Auto-Sharing
            <input
              name="minDiscount"
              type="number"
              min={0}
              max={95}
              defaultValue={minDiscount}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-[#0f2942] text-white px-4 py-2 text-xs font-bold"
          >
            Save Threshold
          </button>
        </form>

        <form
          action={enqueueDealSocialAction}
          className="bg-white border border-gray-200 rounded-xl p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-gray-900">
            Approve &amp; Queue Deal for Sharing
          </h2>
          <select
            name="dealId"
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Select published deal...</option>
            {deals.map((d) => (
              <option key={d.id} value={d.id}>
                [{d.discount}% OFF] {d.title}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              name="platform"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
            >
              <option value="TELEGRAM">Telegram</option>
              <option value="WHATSAPP">WhatsApp</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 text-xs font-bold"
            >
              Queue Post
            </button>
          </div>
        </form>
      </div>

      {/* Queue Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-100 font-bold text-sm text-gray-900">
          Social Post Queue ({queue.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-600 uppercase">
            <tr>
              <th className="py-2.5 px-4">Deal</th>
              <th className="py-2.5 px-4">Platform</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Retries</th>
              <th className="py-2.5 px-4">Note / Error</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {queue.map((job) => (
              <tr key={job.id}>
                <td className="py-2.5 px-4 font-semibold max-w-xs truncate">
                  {job.deal.title}
                </td>
                <td className="py-2.5 px-4">{job.platform}</td>
                <td className="py-2.5 px-4 font-bold">{job.status}</td>
                <td className="py-2.5 px-4">{job.retryCount}</td>
                <td className="py-2.5 px-4 text-gray-500 max-w-xs truncate">
                  {job.errorMessage || "—"}
                </td>
                <td className="py-2.5 px-4 text-right">
                  {job.status !== "SUCCESS" && (
                    <form action={retrySocialJobAction.bind(null, job.id)}>
                      <button
                        type="submit"
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        Retry
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {queue.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-gray-500">
                  Social queue is empty.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Delivery Logs */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-100 font-bold text-sm text-gray-900">
          Delivery Logs ({logs.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-600 uppercase">
            <tr>
              <th className="py-2.5 px-4">Time</th>
              <th className="py-2.5 px-4">Platform</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Duration</th>
              <th className="py-2.5 px-4">Error</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 px-4">
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="py-2.5 px-4">{log.platform}</td>
                <td className="py-2.5 px-4 font-bold">{log.status}</td>
                <td className="py-2.5 px-4">{log.durationMs ?? 0} ms</td>
                <td className="py-2.5 px-4 text-red-600 max-w-xs truncate">
                  {log.error || "—"}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-gray-500">
                  No delivery logs recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
