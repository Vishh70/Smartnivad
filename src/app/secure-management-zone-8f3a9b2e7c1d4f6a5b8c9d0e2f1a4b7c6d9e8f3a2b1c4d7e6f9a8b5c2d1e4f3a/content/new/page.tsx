import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { NewContentForm } from "../_components/NewContentForm";

export const metadata = {
  title: "New AI Content Draft",
};

export default async function NewContentPage() {
  await requireAdmin();

  const deals = await prisma.deal.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, store: { select: { name: true } } },
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Create Content Draft
        </h1>
        <p className="text-muted-foreground mt-1">
          Instruct the AI to generate a structured content brief using real
          facts from your database.
        </p>
      </div>

      {!process.env.GEMINI_API_KEY && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <strong>Gemini API not configured:</strong> Set{" "}
          <code>GEMINI_API_KEY</code> in server environment variables to enable
          AI draft generation.
        </div>
      )}

      <div className="bg-card text-card-foreground border rounded-lg p-6">
        <NewContentForm deals={deals} />
      </div>
    </div>
  );
}
