import "server-only";
import { getSession } from "@/src/lib/auth/next-auth";
import { getPostBySlug } from "@/src/lib/queries/post";
import { generatePostUrl } from "@/src/utils";
import {
  defaultPermalinkPrefix,
  defaultPermalinkType,
  matchPermalink,
} from "@/src/utils/permalink";

export type PostForPath = NonNullable<Awaited<ReturnType<typeof getPostBySlug>>>;

/** Published and public: safe to show anyone, crawlers and agents included. */
export function isPubliclyVisible(post: PostForPath) {
  return post.status === "published" && post.visibility !== "private";
}

/**
 * Resolves a public URL path (the catch-all segments) to a post using the
 * configured permalink format. Returns null when the path isn't a post.
 */
export async function findPostByPath(segments: string[] = []) {
  const path = segments.join("/");
  if (!path) return null;

  const firstSegment = segments[0];
  const match =
    defaultPermalinkType === "with_prefix" &&
    firstSegment === defaultPermalinkPrefix
      ? matchPermalink(path, defaultPermalinkType, firstSegment)
      : matchPermalink(path, defaultPermalinkType);
  if (!match?.postname) return null;

  const post = await getPostBySlug(match.postname);
  if (!post || post.status === "deleted") return null;
  return post;
}

/**
 * Whether the current visitor may read the post. Drafts and private posts
 * are limited to their author and to users with dashboard access, so the
 * dashboard's preview links keep working.
 */
export async function canViewPost(post: PostForPath) {
  if (isPubliclyVisible(post)) return true;
  const session = await getSession();
  const user = session?.user;
  if (!user) return false;
  return (
    user.id === post.author_id ||
    user.permissions?.includes("dashboard:access") === true
  );
}

/** Root-relative canonical path of a post, including the base path. */
export function getPostPath(post: PostForPath) {
  return new URL(generatePostUrl(post)).pathname.replace(/\/$/, "");
}
