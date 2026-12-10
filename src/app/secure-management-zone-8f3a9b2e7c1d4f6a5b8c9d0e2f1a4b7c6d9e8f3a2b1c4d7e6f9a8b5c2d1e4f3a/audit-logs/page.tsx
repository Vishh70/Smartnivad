import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Audit Logs & Contact Inbox | Admin",
};

export default async function AdminAuditLogsPage() {
  await requireAdmin();

  const [auditLogs, contactMessages] = await Promise.all([
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Audit Logs &amp; Inquiries
        </h1>
        <p className="text-sm text-gray-500">
          Security audit trail of administrative changes and public contact
          submissions.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-100 font-bold text-sm text-gray-900">
          Admin Audit Trail ({auditLogs.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-600 uppercase">
            <tr>
              <th className="py-2.5 px-4">Timestamp</th>
              <th className="py-2.5 px-4">Admin</th>
              <th className="py-2.5 px-4">Action</th>
              <th className="py-2.5 px-4">Entity</th>
              <th className="py-2.5 px-4">Entity ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 px-4">
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="py-2.5 px-4 font-medium">{log.adminEmail}</td>
                <td className="py-2.5 px-4 font-bold text-blue-700">
                  {log.action}
                </td>
                <td className="py-2.5 px-4">{log.entityType}</td>
                <td className="py-2.5 px-4 font-mono text-gray-500">
                  {log.entityId || "—"}
                </td>
              </tr>
            ))}
            {auditLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-gray-500">
                  No audit events recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3 border-b border-gray-100 font-bold text-sm text-gray-900">
          Contact Inquiries ({contactMessages.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-600 uppercase">
            <tr>
              <th className="py-2.5 px-4">Date</th>
              <th className="py-2.5 px-4">Sender</th>
              <th className="py-2.5 px-4">Subject</th>
              <th className="py-2.5 px-4">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {contactMessages.map((msg) => (
              <tr key={msg.id}>
                <td className="py-2.5 px-4 whitespace-nowrap">
                  {new Date(msg.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="py-2.5 px-4">
                  <div className="font-semibold">{msg.name}</div>
                  <div className="text-gray-500">{msg.email}</div>
                </td>
                <td className="py-2.5 px-4 font-medium">{msg.subject}</td>
                <td className="py-2.5 px-4 max-w-md">{msg.message}</td>
              </tr>
            ))}
            {contactMessages.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-gray-500">
                  No contact submissions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
