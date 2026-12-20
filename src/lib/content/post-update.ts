import type { PostInsert, TPermissions } from "@/src/types";

/** Post columns the editor may change. Ownership, ids and timestamps are not among them. */
const EDITABLE_FIELDS = [
  "title",
  "content",
  "summary",
  "slug",
  "status",
  "visibility",
  "category_id",
  "featured_image_id",
  "allow_comments",
  "send_newsletter",
  "is_sticky",
  "scheduled_at",
  "schedule_id",
  "seo_meta_id",
] as const satisfies readonly (keyof PostInsert)[];

type EditableField = (typeof EDITABLE_FIELDS)[number];

/**
 * The publish date after a status change: set when a post goes live,
 * cleared when it stops being live, untouched otherwise (so editing a
 * published post keeps its date). Returns undefined for "leave as is".
 */
export function publishedAtFor(
  currentStatus: string | null | undefined,
  nextStatus: string | null | undefined,
  now: Date = new Date()
): Date | null | undefined {
  if (nextStatus === undefined || nextStatus === currentStatus) return undefined;
  if (nextStatus === "published") return now;
  if (currentStatus === "published") return null;
  return undefined;
}
export type PostUpdate = Partial<Pick<PostInsert, EditableField>>;

/**
 * The part of an update request that may be applied: known editable fields
 * only. Publishing needs posts:publish; without it a request to publish is
 * refused rather than silently ignored.
 */
export function getPostUpdate(
  body: unknown,
  { permissions, currentStatus }: { permissions: readonly TPermissions[]; currentStatus?: string | null }
): { update: PostUpdate } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Expected an object" };
  const input = body as Record<string, unknown>;
  const update = Object.fromEntries(
    EDITABLE_FIELDS.filter((field) => field in input).map((field) => [field, input[field]])
  ) as PostUpdate;

  if (
    update.status === "published" &&
    currentStatus !== "published" &&
    !permissions.includes("posts:publish")
  ) {
    return { error: "You don't have permission to publish posts" };
  }
  if (update.status !== undefined && !["draft", "published", "deleted"].includes(String(update.status))) {
    return { error: "Unknown status" };
  }
  if ("slug" in update) {
    const slug = typeof update.slug === "string" ? update.slug.trim() : "";
    if (!slug) return { error: "The post URL can't be empty" };
    if (slug.length > 255) return { error: "The post URL is too long" };
    if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug)) {
      return { error: "The post URL may only use letters, numbers and single dashes" };
    }
    update.slug = slug;
  }
  // A schedule publishes the post later, so it needs the same permission.
  if (update.scheduled_at) {
    if (Number.isNaN(new Date(update.scheduled_at as string | Date).getTime())) {
      return { error: "Invalid schedule date" };
    }
    if (!permissions.includes("posts:publish")) {
      return { error: "You don't have permission to schedule posts" };
    }
  }
  return { update };
}
