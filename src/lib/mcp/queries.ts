import "server-only";
import { and, asc, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/src/db";
import { categories, posts, tags } from "@/src/db/schemas";
import { anyContainsText, containsText } from "@/src/db/helpers/search";
import type { ApiActor } from "@/src/lib/api-access/scopes";
import { canEditPost } from "@/src/lib/posts/manage";
import { getPost } from "@/src/lib/queries/post";

/** Drafts, private and binned posts of other people need posts:edit to see. */
export const seesAllPosts = (actor: ApiActor) => actor.permissions.includes("posts:edit");

/** A post by numeric id, post_id (uuid) or slug, with its category, tags and author. */
export async function findPost(idOrSlug: string | number) {
  const text = String(idOrSlug).trim();
  if (!text) return null;
  return getPost(/^\d+$/.test(text) ? Number(text) : text);
}

/** Whether the actor may read a post: published public posts, or posts they could edit. */
export function canReadPost(actor: ApiActor, post: { status: string | null; visibility: string | null; author_id: string }) {
  if (post.status === "published" && post.visibility !== "private") return true;
  return post.author_id === actor.userId || seesAllPosts(actor);
}

export function canEdit(actor: ApiActor, post: { author_id: string }) {
  return canEditPost({ id: actor.userId, permissions: actor.permissions }, post);
}

export type PostListFilters = {
  status: "draft" | "published" | "scheduled" | "deleted" | "any";
  search?: string;
  category?: string;
  mine: boolean;
  page: number;
  limit: number;
};

export async function listPostsFor(actor: ApiActor, filters: PostListFilters) {
  const conditions = [
    filters.status === "any"
      ? ne(posts.status, "deleted")
      : filters.status === "scheduled"
        ? and(eq(posts.status, "draft"), sql`${posts.scheduled_at} is not null`)
        : eq(posts.status, filters.status),
    filters.search ? anyContainsText([posts.title, posts.summary], filters.search) : undefined,
    filters.category
      ? inArray(
          posts.category_id,
          db
            .select({ id: categories.id })
            .from(categories)
            .where(or(eq(categories.slug, filters.category), containsText(categories.name, filters.category)))
        )
      : undefined,
    filters.mine ? eq(posts.author_id, actor.userId) : undefined,
    // Other people's unpublished or private posts stay hidden without posts:edit.
    seesAllPosts(actor)
      ? undefined
      : or(eq(posts.author_id, actor.userId), and(eq(posts.status, "published"), ne(posts.visibility, "private"))),
  ];
  const where = and(...conditions);

  const [[{ count }], rows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(posts).where(where),
    db.query.posts.findMany({
      where,
      orderBy: [desc(posts.updated_at), desc(posts.id)],
      limit: filters.limit,
      offset: (filters.page - 1) * filters.limit,
      columns: {
        id: true,
        post_id: true,
        title: true,
        slug: true,
        summary: true,
        status: true,
        visibility: true,
        author_id: true,
        scheduled_at: true,
        published_at: true,
        updated_at: true,
        created_at: true,
      },
      with: {
        category: { columns: { name: true, slug: true } },
        author: { columns: { name: true } },
      },
    }),
  ]);
  const total = Number(count);
  return { total, page: filters.page, totalPages: Math.ceil(total / filters.limit), posts: rows };
}

export async function listCategories() {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      posts: sql<number>`(select count(*) from Posts where Posts.category_id = ${categories.id} and Posts.status = 'published')`,
    })
    .from(categories)
    .orderBy(asc(categories.name));
}

export async function listTags(search: string | undefined, limit: number) {
  return db
    .select({ id: tags.id, name: tags.name, slug: tags.slug })
    .from(tags)
    .where(search ? anyContainsText([tags.name, tags.slug], search) : undefined)
    .orderBy(asc(tags.name))
    .limit(limit);
}
