import { db } from "@/src/db";
import { postTags, tags } from "@/src/db/schemas/posts.sql";
import { getPlainPost } from "@/src/lib/queries/post";
import { and, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { getSession } from "@/src/lib/auth/next-auth";

/** Tag ids from a request body: positive integers only. */
function parseTagIds(value: unknown) {
  if (!Array.isArray(value)) return null;
  const ids = value.map(Number);
  return ids.every((id) => Number.isInteger(id) && id > 0) ? ids : null;
}

/** Changing a post's tags needs the same rights as editing the post. */
async function withPostEditAccess(slugOrPostId: string, handler: () => Promise<NextResponse>) {
  const [session, post] = await Promise.all([getSession(), getPlainPost(slugOrPostId)]);
  return checkPermission(
    { requiredPermission: "posts:edit", isOwner: !!post && post.author_id === session?.user?.id },
    handler
  );
}

export async function GET(request: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const params = await props.params;
  try {
    const { slugOrPostId } = params;

    const post = await getPlainPost(slugOrPostId);

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const postTagsList = await db
      .select({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(tags)
      .innerJoin(postTags, eq(tags.id, postTags.tag_id))
      .where(eq(postTags.post_id, post.id));

    return NextResponse.json({
      data: postTagsList,
      message: "Post tags retrieved successfully",
    });
  } catch (error) {
    console.error("Error fetching post tags:", error);
    return NextResponse.json(
      { error: "Internal Server Error", data: null },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const { slugOrPostId } = await props.params;
  return withPostEditAccess(slugOrPostId, async () => {
    try {
      const tagIds = parseTagIds((await request.json())?.tagIds);
      if (!tagIds) return NextResponse.json({ error: "tagIds must be an array of ids" }, { status: 400 });
      const post = await getPlainPost(slugOrPostId);
      if (!post) return NextResponse.json({ data: null, message: "Post not found" }, { status: 404 });
      if (!tagIds.length) return NextResponse.json({ message: "Nothing to add" });

      const existing = await db
        .select({ tag_id: postTags.tag_id })
        .from(postTags)
        .where(and(eq(postTags.post_id, post.id), inArray(postTags.tag_id, tagIds)));
      const existingIds = new Set(existing.map((tag) => tag.tag_id));
      const newRows = [...new Set(tagIds)]
        .filter((id) => !existingIds.has(id))
        .map((tagId) => ({ post_id: post.id, tag_id: tagId }));
      if (newRows.length) await db.insert(postTags).values(newRows);

      return NextResponse.json({ message: "Tags added to post successfully" });
    } catch (error) {
      console.error("Error adding tags to post:", error);
      return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
  });
}

export async function PATCH(request: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const { slugOrPostId } = await props.params;
  return withPostEditAccess(slugOrPostId, async () => {
    try {
      const tagIds = parseTagIds((await request.json())?.tagIds);
      if (!tagIds) return NextResponse.json({ error: "tagIds must be an array of ids" }, { status: 400 });
      const post = await getPlainPost(slugOrPostId);
      if (!post) return NextResponse.json({ data: null, message: "Post not found" }, { status: 404 });
      if (tagIds.length) {
        await db
          .delete(postTags)
          .where(and(eq(postTags.post_id, post.id), inArray(postTags.tag_id, tagIds)));
      }
      return NextResponse.json({ message: "Tags removed from post successfully" });
    } catch (error) {
      console.error("Error removing tags from post:", error);
      return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
  });
}
