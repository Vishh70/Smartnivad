import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProfilePage from "@/app/(public)/profile/page";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Price Alerts | SmartNivad",
  description: "Manage your target-price drop alerts on SmartNivad.",
  alternates: { canonical: "/alerts" },
};

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user?.id) {
    redirect("/login");
  }
  return <ProfilePage />;
}
