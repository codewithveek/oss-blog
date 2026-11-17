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
  return { update };
}
