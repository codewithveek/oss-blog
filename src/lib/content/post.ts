import { withBasePath } from "@/src/lib/base-path";
import { format } from "date-fns";
import type { FeaturedPostType, PostSelect } from "@/src/types";
import {
  decodeAndSanitizeHtml,
  objectToQueryParams,
  shortenText,
  stripHtml,
} from "@/src/utils";

type AnyPost = PostSelect | FeaturedPostType;

/** Featured image URL, or a generated cover when the post has none. */
export function getPostImage(post: AnyPost, size = { w: 1200, h: 800 }) {
  return (
    post?.featured_image?.url ||
    withBasePath(`/api/og?${objectToQueryParams({
      title: post?.title,
      date: post?.published_at || post?.created_at,
      username: post?.author?.username,
      avatar: post?.author?.avatar,
      name: post?.author?.name,
      category: post?.category?.name,
      // The title is shown next to the cover on the site; see /api/og.
      variant: "cover",
      ...size,
    })}`)
  );
}

function getPostDate(post: AnyPost) {
  const value = post?.published_at || post?.created_at;
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Publication date in the short form used across the site, e.g. "11 Feb 2022". */
export function formatPostDate(post: AnyPost) {
  const date = getPostDate(post);
  return date ? format(date, "d MMM yyyy") : "";
}

/** Machine-readable publication date for `<time dateTime>`. */
export function getPostIsoDate(post: AnyPost) {
  return getPostDate(post)?.toISOString();
}

/** Summary if the author wrote one, otherwise the start of the content. */
export function getPostExcerpt(post: AnyPost, length = 140) {
  if (post?.summary) return post.summary;
  const text = stripHtml(decodeAndSanitizeHtml(post?.content || ""))
    .replace(/\s+/g, " ")
    .trim();
  return shortenText(text, length);
}

export function getInitials(name?: string | null) {
  return (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
