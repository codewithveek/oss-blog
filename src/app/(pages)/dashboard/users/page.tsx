import type { Metadata } from "next";
import UsersDashboard from "@/src/app/components/pages/Dashboard/Users";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Users" };

export default async function Page() {
  await requirePermission("users:read");
  return <UsersDashboard />;
}
