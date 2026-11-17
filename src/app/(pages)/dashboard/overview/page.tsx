import type { Metadata } from "next";
import Overview from "@/src/app/components/pages/Dashboard/Overview";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Overview" };

export default async function Page() {
  await requirePermission("analytics:view");
  return <Overview />;
}
