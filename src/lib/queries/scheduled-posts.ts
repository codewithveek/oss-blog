import "server-only";
import { and, eq, isNotNull, lte } from "drizzle-orm";
import { db } from "@/src/db";
import { posts } from "@/src/db/schemas";

/**
 * Publishes drafts whose scheduled time has passed. Safe to run as often
 * as you like: a post is only picked up while it is still a draft.
 */
export async function publishDuePosts(now = new Date()) {
  const due = await db
    .select({ id: posts.id, post_id: posts.post_id, scheduled_at: posts.scheduled_at })
    .from(posts)
    .where(
      and(eq(posts.status, "draft"), isNotNull(posts.scheduled_at), lte(posts.scheduled_at, now))
    );

  for (const post of due) {
    await db
      .update(posts)
      // The publish date is the time it was scheduled for, even if the
      // scheduler runs a little late.
      .set({ status: "published", scheduled_at: null, published_at: post.scheduled_at ?? now, updated_at: now })
      .where(and(eq(posts.id, post.id), eq(posts.status, "draft")));
  }
  return due.map((post) => post.post_id);
}
