import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createSaleEventAction, deleteSaleEventAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Manage Sale Events | Admin",
};

export default async function AdminSalesPage() {
  await requireAdmin();

  const [events, stores] = await Promise.all([
    prisma.saleEvent.findMany({
      include: { store: true, _count: { select: { deals: true } } },
      orderBy: { startDate: "desc" },
    }),
    prisma.store.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Manage Sale Events ({events.length})
        </h1>
        <p className="text-sm text-gray-500">
          Schedule and manage major retail sale festivals and bank-offer
          campaigns.
        </p>
      </div>

      <form
        action={createSaleEventAction}
        className="bg-white border border-gray-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <h2 className="sm:col-span-2 lg:col-span-3 text-base font-bold text-gray-900">
          Create Sale Event
        </h2>
        <input
          name="title"
          required
          placeholder="Event title (e.g. Amazon Great Indian Festival)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <select
          name="storeId"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All / Multi-Store</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          name="description"
          placeholder="Short description"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <label className="text-xs font-bold text-gray-600">
          Start Date
          <input
            name="startDate"
            type="date"
            required
            className="w-full mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-xs font-bold text-gray-600">
          End Date
          <input
            name="endDate"
            type="date"
            required
            className="w-full mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <div className="flex items-end justify-between gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 py-2">
            <input type="checkbox" name="isFeatured" /> Featured
          </label>
          <button
            type="submit"
            className="rounded-lg bg-[#0f2942] hover:bg-[#173b5e] text-white px-5 py-2 text-sm font-bold"
          >
            Create Event
          </button>
        </div>
      </form>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
            <tr>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Store</th>
              <th className="py-3 px-4">Dates</th>
              <th className="py-3 px-4">Deals</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="py-3 px-4 font-semibold">{ev.title}</td>
                <td className="py-3 px-4">{ev.store?.name || "Multi-Store"}</td>
                <td className="py-3 px-4 text-xs text-gray-600">
                  {new Date(ev.startDate).toLocaleDateString("en-IN")} –{" "}
                  {new Date(ev.endDate).toLocaleDateString("en-IN")}
                </td>
                <td className="py-3 px-4">{ev._count.deals}</td>
                <td className="py-3 px-4 text-right">
                  <form action={deleteSaleEventAction.bind(null, ev.id)}>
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
            {events.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-500">
                  No sale events scheduled yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
