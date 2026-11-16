import "server-only";
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { db } from "@/src/db";
import { posts } from "@/src/db/schemas";
import { getPostExcerpt } from "@/src/lib/content/post";
import { generatePostUrl } from "@/src/utils";

/** What a post card embedded in an article needs to show a linked post. */
export type LinkedPost = {
  title: string;
  url: string;
  excerpt: string;
  image?: { url: string; alt: string } | null;
};

/** Post-card ids referenced in post HTML (the `postids` attribute). */
export function getLinkedPostIds(html: string) {
  return [...html.matchAll(/postids="([^"]*)"/g)].flatMap((match) =>
    match[1].split(",").map((id) => id.trim()).filter(Boolean)
  );
}

/**
 * Resolves the posts referenced by post cards, keyed by post_id. Only
 * published, public posts are returned, so a card can never reveal a draft.
 */
export async function getLinkedPosts(html: string): Promise<Record<string, LinkedPost>> {
  const ids = [...new Set(getLinkedPostIds(html))];
  if (!ids.length) return {};

  const rows = await db.query.posts.findMany({
    where: and(
      inArray(posts.post_id, ids),
      eq(posts.status, "published"),
      or(isNull(posts.visibility), eq(posts.visibility, "public"))
    ),
    with: {
      category: { columns: { slug: true, name: true } },
      featured_image: { columns: { url: true, alt_text: true } },
    },
  });

  return Object.fromEntries(
    rows.map((row) => [
      row.post_id,
      {
        title: row.title || "Untitled",
        url: generatePostUrl(row as Parameters<typeof generatePostUrl>[0]),
        excerpt: getPostExcerpt(row as Parameters<typeof getPostExcerpt>[0], 140),
        image: row.featured_image
          ? { url: row.featured_image.url, alt: row.featured_image.alt_text || "" }
          : null,
      },
    ])
  );
}
