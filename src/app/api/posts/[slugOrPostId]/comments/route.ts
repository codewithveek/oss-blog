import { and, desc, eq, or, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/db";
import { comments, posts } from "@/src/db/schemas";
import { getSession } from "@/src/lib/auth/next-auth";
import {
  findCommentablePost,
  initialCommentStatus,
  validateCommentContent,
} from "@/src/lib/comments";

/** Approved comments on a published, public post. */
export async function GET(request: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const { slugOrPostId } = await props.params;
  const { searchParams } = request.nextUrl;
  const page = Number(searchParams.get("page") ?? "1");
  const limit = Number(searchParams.get("limit") ?? "10");
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return NextResponse.json({ error: "Invalid pagination" }, { status: 400 });
  }

  try {
    const post = await db.query.posts.findFirst({
      where: or(eq(posts.slug, slugOrPostId), eq(posts.post_id, slugOrPostId)),
      columns: { id: true, status: true, visibility: true },
    });
    if (!post || post.status !== "published" || post.visibility === "private") {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Pending, rejected and deleted comments used to be shown to everyone.
    const visible = and(eq(comments.post_id, post.id), eq(comments.status, "approved"));
    const [rows, [{ total }]] = await Promise.all([
      db.query.comments.findMany({
        where: visible,
        limit,
        offset: (page - 1) * limit,
        orderBy: [desc(comments.created_at), desc(comments.id)],
        columns: { id: true, content: true, created_at: true, post_id: true },
        with: { author: { columns: { name: true, avatar: true, username: true } } },
      }),
      db.select({ total: sql<number>`count(*)` }).from(comments).where(visible),
    ]);

    return NextResponse.json({
      data: rows,
      meta: { page, limit, total: Number(total), totalPages: Math.ceil(Number(total) / limit) },
    });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 });
  }
}

/**
 * Adds a comment. Needs a signed-in account allowed to comment, on a
 * published post with comments open. Held for review when moderation is on.
 */
export async function POST(request: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const { slugOrPostId } = await props.params;
  const session = await getSession();
  const user = session?.user;
  if (!user) return NextResponse.json({ message: "Sign in to comment" }, { status: 401 });
  if (!user.permissions?.includes("comments:create")) {
    return NextResponse.json({ message: "Your account can't comment" }, { status: 403 });
  }

  try {
    const target = await findCommentablePost(slugOrPostId);
    if ("error" in target) return NextResponse.json({ message: target.error }, { status: target.status });

    const body = await request.json().catch(() => ({}));
    const checked = validateCommentContent(body?.content);
    if ("error" in checked) return NextResponse.json({ message: checked.error }, { status: 400 });

    const status = await initialCommentStatus(user.permissions.includes("comments:moderate"));
    const [created] = await db
      .insert(comments)
      .values({ post_id: target.post.id, content: checked.content, author_id: user.id, status })
      .$returningId();

    return NextResponse.json(
      {
        data: { id: created.id, status },
        message: status === "approved" ? "Comment posted" : "Comment sent for review",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json({ message: "Failed to post the comment" }, { status: 500 });
  }
}
