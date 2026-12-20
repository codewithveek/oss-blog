import "server-only";
import { and, eq, inArray, like, ne, or } from "drizzle-orm";
import { decode } from "html-entities";
import { revalidateTag } from "next/cache";
import { db } from "@/src/db";
import { categories, postTags, posts, tags } from "@/src/db/schemas";
import { sanitizeStoredPostHtml } from "@/src/lib/content/sanitize";
import { getPostUpdate, publishedAtFor } from "@/src/lib/content/post-update";
import { pickAvailableSlug } from "@/src/lib/editor/slug";
import { getPostForEditing } from "@/src/lib/queries/post";
import type { TPermissions } from "@/src/types";
import { calculateReadingTime, generateSlug, stripHtml } from "@/src/utils";

/** Whoever is changing posts: a signed-in user or someone acting through an API key. */
export type PostActor = { id: string; permissions: readonly TPermissions[] };

export type ManageResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

const fail = (status: number, message: string) => ({ ok: false, status, message }) as const;

type StoredPost = typeof posts.$inferSelect;

/** Authors may edit their own posts; anyone else needs posts:edit. */
export function canEditPost(actor: PostActor, post: Pick<StoredPost, "author_id">) {
  return post.author_id === actor.id || actor.permissions.includes("posts:edit");
}

export function readingTimeFor(storedHtml: string) {
  return calculateReadingTime(stripHtml(decode(storedHtml)));
}

/** Clears the cached copies of posts after a change. */
export function revalidatePosts() {
  revalidateTag("getPostWithCache", { expire: 0 });
  revalidateTag("getPlainPostWithCache", { expire: 0 });
}

/** Slugs in use that start with base, excluding one post. */
async function takenSlugs(base: string, exceptId?: number) {
  const rows = await db
    .select({ slug: posts.slug })
    .from(posts)
    .where(
      and(
        or(eq(posts.slug, base), like(posts.slug, `${base}-%`)),
        exceptId ? ne(posts.id, exceptId) : undefined
      )
    );
  return rows.map((row) => row.slug);
}

/**
 * Applies an update to a post: editable fields only, publishing and
 * scheduling only with posts:publish, and a free URL. Content arrives in the
 * editor's stored (entity-encoded) format.
 */
export async function updatePost(
  actor: PostActor,
  post: StoredPost,
  body: unknown
): Promise<ManageResult<Awaited<ReturnType<typeof getPostForEditing>>>> {
  if (!canEditPost(actor, post)) return fail(403, "You can't edit this post");

  const result = getPostUpdate(body, { permissions: actor.permissions, currentStatus: post.status });
  if ("error" in result) return fail(/permission/.test(result.error) ? 403 : 400, result.error);
  const { update } = result;

  if (update.status === "deleted" && post.author_id !== actor.id && !actor.permissions.includes("posts:delete")) {
    return fail(403, "You don't have permission to delete posts");
  }

  if (update.slug && update.slug !== post.slug) {
    const base = update.slug;
    const available = pickAvailableSlug(base, await takenSlugs(base, post.id));
    if (available !== base) {
      // A URL made from the title gets the next free number; one typed by
      // hand is refused, so the writer decides.
      const fromTitle = typeof update.title === "string" && base === generateSlug(update.title);
      if (!fromTitle) return fail(409, "Another post already uses this URL");
      update.slug = available;
    }
  }

  const now = new Date();
  const publishedAt = publishedAtFor(post.status, update.status, now);
  await db
    .update(posts)
    .set({
      ...update,
      ...(typeof update.content === "string" && {
        content: sanitizeStoredPostHtml(update.content),
        reading_time: readingTimeFor(update.content),
      }),
      // Only touch the schedule when it was sent; autosaves (which send
      // changed fields only) used to clear it.
      ...("scheduled_at" in update && {
        scheduled_at: update.scheduled_at ? new Date(update.scheduled_at) : null,
      }),
      ...(publishedAt !== undefined && { published_at: publishedAt }),
      updated_at: now,
    })
    .where(eq(posts.id, post.id));
  revalidatePosts();
  return { ok: true, data: await getPostForEditing(post.id) };
}

export type NewPost = {
  title: string;
  /** Stored (entity-encoded) HTML. */
  content?: string;
  summary?: string | null;
  slug?: string;
  category_id?: number | null;
  status?: "draft" | "published";
  visibility?: "public" | "private";
  featured_image_id?: number | null;
  scheduled_at?: string | Date | null;
};

/** Creates a post owned by the actor. Publishing needs posts:publish. */
export async function createPost(actor: PostActor, input: NewPost): Promise<ManageResult<StoredPost>> {
  if (!actor.permissions.includes("posts:create")) return fail(403, "You don't have permission to create posts");

  const title = input.title.trim().slice(0, 255);
  if (!title) return fail(400, "A post needs a title");
  const check = getPostUpdate(
    {
      ...(input.slug !== undefined && { slug: input.slug }),
      ...(input.status && { status: input.status }),
      ...(input.scheduled_at && { scheduled_at: input.scheduled_at }),
    },
    { permissions: actor.permissions, currentStatus: "draft" }
  );
  if ("error" in check) return fail(/permission/.test(check.error) ? 403 : 400, check.error);

  const base = check.update.slug ?? (generateSlug(title).slice(0, 240) || `untitled-${Date.now()}`);
  const slug = pickAvailableSlug(base, await takenSlugs(base));
  if (check.update.slug && slug !== base) return fail(409, "Another post already uses this URL");

  const content = input.content ? sanitizeStoredPostHtml(input.content) : "";
  const [{ id }] = await db
    .insert(posts)
    .values({
      title,
      content,
      summary: input.summary?.slice(0, 500) ?? null,
      slug,
      author_id: actor.id,
      status: input.status ?? "draft",
      visibility: input.visibility ?? "public",
      category_id: input.category_id ?? null,
      featured_image_id: input.featured_image_id ?? null,
      scheduled_at: input.scheduled_at ? new Date(input.scheduled_at) : null,
      published_at: input.status === "published" ? new Date() : null,
      reading_time: readingTimeFor(content),
    })
    .$returningId();
  revalidatePosts();
  const created = await db.query.posts.findFirst({ where: eq(posts.id, id) });
  return { ok: true, data: created! };
}

/** Replaces a post's tags with the given ones. */
export async function setPostTags(postId: number, tagIds: number[]) {
  const ids = [...new Set(tagIds)];
  const existing = ids.length ? await db.select({ id: tags.id }).from(tags).where(inArray(tags.id, ids)) : [];
  await db.transaction(async (tx) => {
    await tx.delete(postTags).where(eq(postTags.post_id, postId));
    if (existing.length) await tx.insert(postTags).values(existing.map((tag) => ({ post_id: postId, tag_id: tag.id })));
  });
  return existing.map((tag) => tag.id);
}

/**
 * Tag ids for names, creating tags that don't exist yet when allowed.
 * Matching is by slug, so "Next.js" and "nextjs" are the same tag.
 */
export async function resolveTagNames(names: string[], { create }: { create: boolean }) {
  const wanted = new Map<string, string>();
  for (const name of names) {
    const clean = name.trim().slice(0, 100);
    const slug = generateSlug(clean);
    if (clean && slug && !wanted.has(slug)) wanted.set(slug, clean);
  }
  if (!wanted.size) return { ids: [] as number[], missing: [] as string[] };

  const found = await db.select({ id: tags.id, slug: tags.slug }).from(tags).where(inArray(tags.slug, [...wanted.keys()]));
  const bySlug = new Map(found.map((tag) => [tag.slug, tag.id]));
  const missing = [...wanted.entries()].filter(([slug]) => !bySlug.has(slug));
  if (create && missing.length) {
    await db.insert(tags).values(missing.map(([slug, name]) => ({ name, slug })));
    const added = await db.select({ id: tags.id, slug: tags.slug }).from(tags).where(inArray(tags.slug, missing.map(([slug]) => slug)));
    for (const tag of added) bySlug.set(tag.slug, tag.id);
  }
  return {
    ids: [...wanted.keys()].map((slug) => bySlug.get(slug)).filter((id): id is number => !!id),
    missing: create ? [] : missing.map(([, name]) => name),
  };
}

/** A category id by id, slug or name. */
export async function resolveCategory(value: string | number) {
  const text = String(value).trim();
  const row = await db.query.categories.findFirst({
    where: /^\d+$/.test(text)
      ? eq(categories.id, Number(text))
      : or(eq(categories.slug, generateSlug(text)), eq(categories.name, text)),
    columns: { id: true, name: true, slug: true },
  });
  return row ?? null;
}
