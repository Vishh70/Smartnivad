import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { toggleUserRoleAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Manage Users | Admin",
};

export default async function AdminUsersPage() {
  await requireAdmin();

  const users = await prisma.user.findMany({
    include: {
      _count: { select: { wishlist: true, priceAlerts: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Users &amp; Roles ({users.length})
        </h1>
        <p className="text-sm text-gray-500">
          View registered shoppers, saved wishlist counts, and manage role
          assignments.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
            <tr>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Wishlist / Alerts</th>
              <th className="py-3 px-4">Joined</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-semibold">{u.name || "—"}</td>
                <td className="py-3 px-4 text-gray-600">{u.email || "—"}</td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                      u.role === "ADMIN"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-gray-600">
                  {u._count.wishlist} saved · {u._count.priceAlerts} alerts
                </td>
                <td className="py-3 px-4 text-xs text-gray-500">
                  {new Date(u.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="py-3 px-4 text-right">
                  <form action={toggleUserRoleAction.bind(null, u.id)}>
                    <button
                      type="submit"
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Toggle Role
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  No registered users yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
