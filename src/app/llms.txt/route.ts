import { NextResponse } from "next/server";
import { queryCategoriesWithFilters } from "@/src/lib/queries/categories";
import { getPosts } from "@/src/lib/queries/posts";
import { getSettings } from "@/src/lib/queries/settings";
import type { PostSelect } from "@/src/types";
import { generatePostUrl } from "@/src/utils";
import { getSiteUrl } from "@/src/utils/url";

/**
 * /llms.txt (https://llmstxt.org): a short Markdown index that tells AI
 * agents what this blog is and where the Markdown version of each article
 * lives. Served under the base path, so it covers only the blog's URLs.
 */
// Rendered per request (and cached by the CDN through Cache-Control) so a
// database hiccup during a build can never bake an empty index.
export const dynamic = "force-dynamic";

const MAX_ARTICLES = 100;

export async function GET() {
  let settings, posts, categories;
  try {
    [settings, posts, categories] = await Promise.all([
      getSettings(),
      getPosts({ limit: MAX_ARTICLES }),
      queryCategoriesWithFilters({ hasPostsOnly: true, limit: 50 }),
    ]);
  } catch (error) {
    console.error("llms.txt failed:", error);
    // Tell agents to retry rather than serving an empty index.
    return new NextResponse("# Temporarily unavailable\n", {
      status: 503,
      headers: { "Content-Type": "text/markdown; charset=utf-8", "Retry-After": "60" },
    });
  }

  const siteUrl = getSiteUrl();
  const name = settings?.siteName?.value || "Blog";
  const description = settings?.siteDescription?.value;

  const articleLines = (posts.data as PostSelect[])
    .filter(Boolean)
    .map((post) => {
      const summary = post?.summary?.replace(/\s+/g, " ").trim();
      return `- [${post?.title}](${generatePostUrl(post)}.md)${summary ? `: ${summary}` : ""}`;
    });

  const categoryList = (categories?.data ?? []) as { name: string; slug: string }[];
  const topicLines = categoryList.map(
    (category) => `- [${category.name}](${siteUrl}/category/${category.slug}.md)`
  );

  const sections = [
    `# ${name}`,
    description ? `> ${description}` : "",
    [
      "Every article is available as Markdown by appending `.md` to its URL,",
      "or by requesting its normal URL with `Accept: text/markdown`.",
    ].join(" "),
    articleLines.length ? `## Articles\n\n${articleLines.join("\n")}` : "",
    topicLines.length ? `## Topics\n\n${topicLines.join("\n")}` : "",
    [
      "## Optional",
      "",
      `- [All articles](${siteUrl}/articles.md): the full article listing`,
      `- [Home](${siteUrl}/index.md): the blog's front page`,
    ].join("\n"),
  ];

  return new NextResponse(sections.filter(Boolean).join("\n\n") + "\n", {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
