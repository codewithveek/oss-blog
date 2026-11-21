import type { Metadata } from "next";
import CommentsPage from "@/src/app/components/pages/Dashboard/Comments";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Comments" };

export default async function Page() {
  await requirePermission("comments:moderate");
  return <CommentsPage />;
}
