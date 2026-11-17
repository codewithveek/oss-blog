import type { Metadata } from "next";
import DashboardTaxonomyPage from "@/src/app/components/pages/Dashboard/Taxonomies";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Taxonomies" };

export default async function Page() {
  await requirePermission("categories:read");
  return <DashboardTaxonomyPage />;
}
