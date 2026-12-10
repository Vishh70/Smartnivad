import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  createCouponAction,
  toggleCouponStatusAction,
  deleteCouponAction,
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Manage Coupons | Admin",
};

export default async function AdminCouponsPage() {
  await requireAdmin();

  const [coupons, stores, categories] = await Promise.all([
    prisma.coupon.findMany({
      include: { store: true, category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.store.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Manage Coupons ({coupons.length})
        </h1>
        <p className="text-sm text-gray-500">
          Create, verify, publish, or remove store promo codes.
        </p>
      </div>

      {/* Add Coupon Form */}
      <form
        action={createCouponAction}
        className="bg-white border border-gray-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <h2 className="sm:col-span-2 lg:col-span-3 text-base font-bold text-gray-900">
          Add New Coupon
        </h2>
        <input
          name="title"
          required
          placeholder="Coupon title (e.g. Flat 10% off Electronics)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          name="code"
          placeholder="Promo code (optional)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
        />
        <input
          name="discountText"
          required
          placeholder="Badge text (e.g. 10% OFF)"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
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
        <select
          name="categoryId"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Any Category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          name="affiliateUrl"
          type="url"
          required
          placeholder="https://merchant.com/offer?tag=..."
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          name="instructions"
          placeholder="Apply instructions"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          name="terms"
          placeholder="Terms & conditions"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          name="expiresAt"
          type="date"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <input type="checkbox" name="isVerified" defaultChecked />
          Verified Coupon
        </label>
        <div className="sm:col-span-2 flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-[#0f2942] hover:bg-[#173b5e] text-white px-5 py-2 text-sm font-bold"
          >
            Publish Coupon
          </button>
        </div>
      </form>

      {/* Coupon Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
            <tr>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Store</th>
              <th className="py-3 px-4">Clicks</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-medium max-w-xs truncate">
                  {c.title}
                </td>
                <td className="py-3 px-4 font-mono text-xs">{c.code || "—"}</td>
                <td className="py-3 px-4">{c.store.name}</td>
                <td className="py-3 px-4">{c.clicks}</td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      c.status === "PUBLISHED"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  <form
                    action={toggleCouponStatusAction.bind(null, c.id)}
                    className="inline"
                  >
                    <button
                      type="submit"
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      {c.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                  <form
                    action={deleteCouponAction.bind(null, c.id)}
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
            {coupons.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  No coupons found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
