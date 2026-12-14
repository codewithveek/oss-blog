import { redirect } from "next/navigation";

/** Old editor address; drafts now open at /dashboard/posts/edit/<id>. */
export default async function Page(props: { params: Promise<{ postId: string }> }) {
  const { postId } = await props.params;
  redirect(`/dashboard/posts/edit/${encodeURIComponent(postId)}`);
}
