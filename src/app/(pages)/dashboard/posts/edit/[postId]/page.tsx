import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostEditor } from "@/src/components/editor/post-editor";
import { getSession } from "@/src/lib/auth/next-auth";
import { getPostForEditing } from "@/src/lib/queries/post";

export const metadata: Metadata = { title: "Edit post" };

export default async function Page(props: { params: Promise<{ postId: string }> }) {
  const { postId } = await props.params;
  const [session, post] = await Promise.all([getSession(), getPostForEditing(postId)]);
  if (!session?.user) redirect("/auth/signin");
  if (!post) notFound();

  // Same rule as the post API: editors, or the post's own author.
  const permissions = session.user.permissions ?? [];
  const isAuthor = post.author_id === session.user.id;
  if (!isAuthor && !permissions.includes("posts:edit")) redirect("/dashboard/posts?denied=1");

  return (
    <PostEditor
      post={post}
      access={{
        canPublish: permissions.includes("posts:publish"),
        canDelete: permissions.includes("posts:delete"),
      }}
    />
  );
}
