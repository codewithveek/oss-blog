import { sanitizeStoredPostHtml } from "@/src/lib/content/sanitize";
import { db } from "@/src/db";
import { posts } from "@/src/db/schemas";
import { checkPermission } from "@/src/lib/auth/check-permission";
import { getSession } from "@/src/lib/auth/next-auth";
import {
  getPlainPost,
  getPlainPostWithCache,
  getPost,
  getPostForEditing,
} from "@/src/lib/queries/post";
import {
  calculateReadingTime,
  decodeAndSanitizeHtml,
  generateSlug,
  stripHtml,
} from "@/src/utils";
import { and, eq, like, ne, or } from "drizzle-orm";
import { pickAvailableSlug } from "@/src/lib/editor/slug";
import { canViewPost } from "@/src/lib/queries/post-by-path";
import { getPostUpdate } from "@/src/lib/content/post-update";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const params = await props.params;
  try {
    const { slugOrPostId } = params;

    const post = await getPost(slugOrPostId);

    // Drafts, private and deleted posts are invisible to the public: the
    // same 404 as a missing post, so their existence isn't revealed.
    if (!post || post.status === "deleted" || !(await canViewPost(post)))
      return NextResponse.json(
        { data: null, message: "Post not found" },
        { status: 404 }
      );

    return NextResponse.json({
      data: post,
      message: "Post retrieved successfully",
    });
  } catch (error: any) {
    return NextResponse.json(
      { data: null, error: "Error retrieving post" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const params = await props.params;
  const { slugOrPostId } = params;
  const body = await req.json();
  const session = await getSession();
  const oldPost = await getPlainPostWithCache(slugOrPostId);
  return await checkPermission(
    {
      requiredPermission: "posts:edit",
      isOwner: oldPost?.author_id === session?.user?.id,
    },
    async () => {
      try {
        if (!oldPost)
          return NextResponse.json(
            {
              message: "Post not found",
            },
            { status: 404 }
          );

        // Only editable fields are applied (the whole body used to be, so
        // authors could change author_id or publish without permission).
        const result = getPostUpdate(body, {
          permissions: session?.user?.permissions ?? [],
          currentStatus: oldPost.status,
        });
        if ("error" in result) {
          return NextResponse.json({ message: result.error }, { status: /permission/.test(result.error) ? 403 : 400 });
        }
        const { update } = result;
        if (update.slug && update.slug !== oldPost.slug) {
          const base = update.slug;
          const taken = await db
            .select({ slug: posts.slug })
            .from(posts)
            .where(
              and(
                or(eq(posts.slug, base), like(posts.slug, `${base}-%`)),
                ne(posts.id, oldPost.id)
              )
            );
          const available = pickAvailableSlug(base, taken.map((row) => row.slug));
          if (available !== base) {
            // A URL made from the title gets the next free number; one typed
            // by hand is refused, so the writer decides.
            const fromTitle = typeof update.title === "string" && base === generateSlug(update.title);
            if (!fromTitle) {
              return NextResponse.json(
                { message: "Another post already uses this URL" },
                { status: 409 }
              );
            }
            update.slug = available;
          }
        }

        await db
          .update(posts)
          .set({
            ...update,
            ...(typeof update.content === "string" && {
              content: sanitizeStoredPostHtml(update.content),
              reading_time: calculateReadingTime(
                stripHtml(decodeAndSanitizeHtml(update.content))
              ),
            }),
            // Only touch the schedule when it was sent; autosaves (which
            // send changed fields only) used to clear it.
            ...("scheduled_at" in update && {
              scheduled_at: update.scheduled_at ? new Date(update.scheduled_at) : null,
            }),
            updated_at: new Date(),
          })
          .where(
            or(eq(posts.slug, slugOrPostId), eq(posts.post_id, slugOrPostId))
          );
        const post = await getPostForEditing(slugOrPostId);
        revalidateTag("getPostWithCache", { expire: 0 });
        revalidateTag("getPlainPostWithCache", { expire: 0 });

        return NextResponse.json(
          {
            data: post,
            message: "Post updated successfully",
            lastUpdate: new Date().getTime(),
          },
          {
            status: 200,
          }
        );
      } catch (error) {
        console.log("Error", error);

        return NextResponse.json(
          { data: null, error: "Internal Server Error" },
          { status: 500 }
        );
      }
    }
  );
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ slugOrPostId: string }> }) {
  const params = await props.params;
  const { slugOrPostId } = params;
  const oldPost = await getPlainPost(slugOrPostId);
  return await checkPermission(
    {
      requiredPermission: "posts:delete",
    },
    async () => {
      try {
        if (!oldPost)
          return NextResponse.json(
            {
              message: "Post not found",
            },
            { status: 404 }
          );
        await db
          .update(posts)
          .set({ status: "deleted" })
          .where(
            or(eq(posts.slug, slugOrPostId), eq(posts.post_id, slugOrPostId))
          );
        revalidateTag("getPostWithCache", { expire: 0 });
        revalidateTag("getPlainPostWithCache", { expire: 0 });
        return NextResponse.json(
          {
            message: "Post deleted successfully",
          },
          { status: 200 }
        );
      } catch (error) {
        console.log("Error", error);
        return NextResponse.json(
          { data: null, error: "Internal Server Error" },
          { status: 500 }
        );
      }
    }
  );
}
