import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { decode } from "html-entities";
import { db } from "@/src/db";
import { comments } from "@/src/db/schemas";
import { containsText } from "@/src/db/helpers/search";
import { getSettings } from "@/src/lib/queries/settings";

export const COMMENT_STATUSES = ["approved", "pending", "disapproved", "deleted"] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];
export const MAX_COMMENT_LENGTH = 5000;

/** The post a new comment goes on, if it accepts comments. */
export async function findCommentablePost(slugOrPostId: string) {
  const post = await db.query.posts.findFirst({
    where: (p, { or }) => or(eq(p.slug, slugOrPostId), eq(p.post_id, slugOrPostId)),
    columns: { id: true, status: true, visibility: true, allow_comments: true },
  });
  if (!post) return { error: "Post not found", status: 404 } as const;
  if (post.status !== "published" || post.visibility === "private") {
    return { error: "Post not found", status: 404 } as const;
  }
  if (!post.allow_comments) return { error: "Comments are closed on this post", status: 403 } as const;
  return { post } as const;
}

/**
 * Comment text as stored: trimmed, length-checked. Clients send it
 * entity-encoded; the limit applies to what the reader sees.
 */
export function validateCommentContent(content: unknown) {
  if (typeof content !== "string") return { error: "Write a comment first" } as const;
  const visible = decode(content).trim();
  if (!visible) return { error: "Write a comment first" } as const;
  if (visible.length > MAX_COMMENT_LENGTH) {
    return { error: `Comments are limited to ${MAX_COMMENT_LENGTH.toLocaleString()} characters` } as const;
  }
  return { content: content.trim() } as const;
}

/** Status for a new comment: held for review when moderation is on. */
export async function initialCommentStatus(isModerator: boolean): Promise<CommentStatus> {
  if (isModerator) return "approved";
  const settings = await getSettings();
  return settings.commentModeration?.enabled ? "pending" : "approved";
}

/** Comments for the moderation screen, newest first, with their post and author. */
export async function listCommentsForModeration({
  status,
  search,
  page,
  limit,
}: {
  status: CommentStatus | "all";
  search: string;
  page: number;
  limit: number;
}) {
  const conditions = [
    status === "all" ? inArray(comments.status, ["approved", "pending", "disapproved"]) : eq(comments.status, status),
  ];
  if (search) conditions.push(containsText(comments.content, search));
  const where = and(...conditions);

  const [rows, [{ total }], counts] = await Promise.all([
    db.query.comments.findMany({
      where,
      limit,
      offset: (page - 1) * limit,
      orderBy: [desc(comments.created_at), desc(comments.id)],
      with: {
        author: { columns: { name: true, avatar: true, username: true, email: true } },
        post: { columns: { title: true, slug: true, post_id: true } },
      },
    }),
    db.select({ total: sql<number>`count(*)` }).from(comments).where(where),
    db
      .select({ status: comments.status, count: sql<number>`count(*)` })
      .from(comments)
      .groupBy(comments.status),
  ]);

  return {
    data: rows,
    counts: Object.fromEntries(counts.map((row) => [row.status, Number(row.count)])),
    meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) },
  };
}

export async function setCommentStatus(id: number, status: CommentStatus) {
  const [result] = await db.update(comments).set({ status, updated_at: new Date() }).where(eq(comments.id, id));
  return result.affectedRows > 0;
}

