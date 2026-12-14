"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/src/db";
import { posts } from "@/src/db/schemas";
import { requirePermission } from "@/src/lib/auth/require-permission";
import { IdGenerator } from "@/src/utils";

/**
 * Creates an empty draft and opens it in the editor. A form action, so
 * only a deliberate click creates a post (a GET used to, and link
 * prefetching could leave stray drafts behind).
 */
export async function createDraftPost() {
  const user = await requirePermission("posts:create");
  const [{ id }] = await db
    .insert(posts)
    .values({
      title: "",
      slug: `untitled-${IdGenerator.bigIntId().substring(0, 10)}`,
      author_id: user.id,
    })
    .$returningId();
  const created = await db.query.posts.findFirst({
    where: eq(posts.id, id),
    columns: { post_id: true },
  });
  if (!created) throw new Error("The new post couldn't be created.");
  redirect(`/dashboard/posts/edit/${created.post_id}`);
}
