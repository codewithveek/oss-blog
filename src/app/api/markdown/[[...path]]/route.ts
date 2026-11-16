import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { db } from "@/src/db";
import { posts } from "@/src/db/schemas";
import { withBasePath } from "@/src/lib/base-path";
import {
  getLinkedPostIds,
  htmlPageToMarkdown,
  postListToMarkdown,
  postToMarkdown,
  type LinkedPost,
} from "@/src/lib/content/markdown";
import { decodePostHtml } from "@/src/lib/content/sanitize";
import {
  findPostByPath,
  getPostPath,
  isPubliclyVisible,
} from "@/src/lib/queries/post-by-path";
import { getPosts } from "@/src/lib/queries/posts";
import { getSettings } from "@/src/lib/queries/settings";
import type { PostSelect } from "@/src/types";
import { generatePostUrl } from "@/src/utils";
import { getSiteUrl } from "@/src/utils/url";

/**
 * Markdown version of any public page, for AI agents.
 *
 * Reached through rewrites in next.config.mjs, never linked directly:
 *   /careers/my-post.md                       → this route, path "careers/my-post"
 *   /careers/my-post  (Accept: text/markdown) → same
 *
 * Articles get a purpose-built document with front matter. Other pages are
 * converted from their rendered <main> content.
 */
export async function GET(
  req: NextRequest,
  props: { params: Promise<{ path?: string[] }> }
) {
  const { path = [] } = await props.params;
  // "/index.md" is the conventional Markdown twin of the home page.
  const segments = path.length === 1 && path[0] === "index" ? [] : path;

  try {
    const post = segments.length ? await findPostByPath(segments) : null;
    if (post) {
      if (!isPubliclyVisible(post)) return notFound();

      // Wrong category segment: point at the canonical Markdown URL.
      const canonicalPath = getPostPath(post);
      if (withBasePath(`/${segments.join("/")}`) !== canonicalPath) {
        return NextResponse.redirect(
          new URL(`${canonicalPath}.md`, req.nextUrl.origin),
          308
        );
      }

      const markdown = postToMarkdown(post, await resolveLinkedPosts(post.content));
      return markdownResponse(markdown, generatePostUrl(post));
    }

    const listing = await renderListing(segments);
    if (listing) return listing;

    return await convertRenderedPage(req, segments);
  } catch (error) {
    console.error("Markdown rendering failed:", error);
    return new NextResponse("# Error\n\nThis page couldn't be rendered as Markdown.\n", {
      status: 500,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }
}

/**
 * Listing pages load their posts in the browser, so converting their HTML
 * would miss the articles. Build those listings from the database instead.
 */
async function renderListing(segments: string[]) {
  const siteUrl = getSiteUrl();
  const listOf = (rows: unknown) =>
    (rows as PostSelect[]).filter(Boolean) as NonNullable<PostSelect>[];
  const postUrl = (post: unknown) =>
    generatePostUrl(post as Parameters<typeof generatePostUrl>[0]);

  if (segments.length === 0) {
    const settings = await getSettings();
    const { data } = await getPosts({ limit: 20 });
    return markdownResponse(
      postListToMarkdown({
        title: settings?.siteName?.value || "Blog",
        description: settings?.siteDescription?.value,
        url: siteUrl,
        posts: listOf(data),
        getUrl: postUrl,
      }),
      siteUrl
    );
  }

  if (segments.length === 1 && segments[0] === "articles") {
    const { data } = await getPosts({ limit: 100 });
    const url = `${siteUrl}/articles`;
    return markdownResponse(
      postListToMarkdown({ title: "All articles", url, posts: listOf(data), getUrl: postUrl }),
      url
    );
  }

  if (segments.length === 2 && segments[0] === "category") {
    const { data } = await getPosts({ category: segments[1], limit: 100 });
    const posts = listOf(data);
    if (!posts.length) return notFound();
    const url = `${siteUrl}/category/${segments[1]}`;
    return markdownResponse(
      postListToMarkdown({
        title: posts[0].category?.name || segments[1],
        description: `Articles filed under ${posts[0].category?.name || segments[1]}.`,
        url,
        posts,
        getUrl: postUrl,
      }),
      url
    );
  }

  return null;
}

/** Titles and URLs for post cards embedded in a post, published ones only. */
async function resolveLinkedPosts(content: string | null) {
  const ids = getLinkedPostIds(decodePostHtml(content));
  const linked = new Map<string, LinkedPost>();
  if (!ids.length) return linked;

  const rows = await db.query.posts.findMany({
    where: and(
      inArray(posts.post_id, ids),
      eq(posts.status, "published"),
      or(isNull(posts.visibility), eq(posts.visibility, "public"))
    ),
    with: { category: { columns: { slug: true } } },
  });
  for (const row of rows) {
    linked.set(row.post_id, {
      title: row.title || "Untitled",
      url: generatePostUrl(row as Parameters<typeof generatePostUrl>[0]),
    });
  }
  return linked;
}

/**
 * Fetches the page as HTML from this app and converts its main content.
 * No cookies are forwarded, so only what an anonymous visitor sees is
 * exposed.
 */
async function convertRenderedPage(req: NextRequest, segments: string[]) {
  const pagePath = withBasePath(`/${segments.join("/")}`);
  const pageUrl = new URL(pagePath, req.nextUrl.origin);
  const response = await fetch(pageUrl, {
    headers: { Accept: "text/html" },
    redirect: "follow",
    cache: "no-store",
  });
  if (!response.ok) return notFound();

  // Report the public URL, not the internal origin the page was fetched from.
  const publicUrl = `${getSiteUrl()}${segments.length ? `/${segments.join("/")}` : ""}`;
  const markdown = htmlPageToMarkdown(await response.text(), publicUrl);
  return markdown ? markdownResponse(markdown, publicUrl) : notFound();
}

function markdownResponse(markdown: string, canonicalUrl: string) {
  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // The same URL can return HTML or Markdown depending on Accept.
      Vary: "Accept",
      // Search engines should index the HTML page, not this copy.
      Link: `<${canonicalUrl}>; rel="canonical"`,
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}

function notFound() {
  return new NextResponse("# Not found\n\nThere is no public page at this address.\n", {
    status: 404,
    headers: { "Content-Type": "text/markdown; charset=utf-8", Vary: "Accept" },
  });
}
