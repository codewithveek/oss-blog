import type { Metadata } from "next";
import { DashboardNewsletterPage } from "@/src/app/components/pages/Dashboard/Newsletter";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Newsletter" };

export default async function Page() {
  await requirePermission("newsletters:read");
  return <DashboardNewsletterPage />;
}
