import { PublicShell } from "@/components/layout/PublicShell";
import { getCategories, getStores } from "@/lib/data";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, stores] = await Promise.all([
    getCategories(),
    getStores(),
  ]);

  return (
    <PublicShell
      categories={categories}
      stores={stores}
      currentYear={new Date().getFullYear()}
    >
      {children}
    </PublicShell>
  );
}
