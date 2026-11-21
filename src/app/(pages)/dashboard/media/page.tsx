import type { Metadata } from "next";
import DashboardMediaPage from "@/src/app/components/pages/Dashboard/Medias";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Media" };

export default async function Page() {
  await requirePermission("media:read");
  return <DashboardMediaPage />;
}
