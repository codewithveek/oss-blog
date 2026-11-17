import type { Metadata } from "next";
import PostsDashboard from "@/src/app/components/pages/Dashboard/AllPosts";
import { requirePermission } from "@/src/lib/auth/require-permission";

export const metadata: Metadata = { title: "Posts" };

export default async function Page() {
  await requirePermission("posts:view");
  return <PostsDashboard />;
}
