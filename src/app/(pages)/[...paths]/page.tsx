import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata, ResolvingMetadata } from "next";

import BlogPage from "@/src/app/components/blog";
import { stripBasePath, withBasePath } from "@/src/lib/base-path";
import { prepareHeadings } from "@/src/lib/content/headings";
import { decodePostHtml } from "@/src/lib/content/sanitize";
import { highlightCodeBlocks } from "@/src/lib/content/highlight";
import { getLinkedPosts } from "@/src/lib/queries/linked-posts";
import {
  canViewPost,
  findPostByPath,
  getPostPath,
  isPubliclyVisible,
  type PostForPath,
} from "@/src/lib/queries/post-by-path";
import { getPosts } from "@/src/lib/queries/posts";
import type { PostSelect } from "@/src/types";
import {
  decodeAndSanitizeHtml,
  generatePostUrl,
  objectToQueryParams,
  shortenText,
  stripHtml,
} from "@/src/utils";
import { getSiteUrl } from "@/src/utils/url";

interface PageProps {
  params: Promise<{ paths?: string[] }>;
}

/** The post for this URL if the visitor may see it, otherwise null. */
async function loadPost(segments: string[] = []) {
  try {
    const post = await findPostByPath(segments);
    return post && (await canViewPost(post)) ? post : null;
  } catch (error) {
    console.error("Failed to load post:", error);
    return null;
  }
}

function describePost(post: PostForPath) {
  return shortenText(
    post.summary || stripHtml(decodeAndSanitizeHtml(post.content || "")),
    200
  );
}

export async function generateMetadata(
  props: PageProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { paths } = await props.params;
  const post = await loadPost(paths);
  if (!post) return {};

  const previousImages = (await parent).openGraph?.images || [];
  const isPublic = isPubliclyVisible(post);
  const url = generatePostUrl(post);

  return {
    title: post.title,
    description: describePost(post),
    creator: post.author?.name,
    authors: [{ name: post.author?.name, url: getSiteUrl() }],
    category: post.category?.name,
    alternates: {
      canonical: url,
      // Markdown twin for AI agents (llms.txt convention).
      ...(isPublic && { types: { "text/markdown": `${url}.md` } }),
    },
    openGraph: {
      images: [
        ...previousImages,
        {
          url:
            post.featured_image?.url ||
            `/api/og?${objectToQueryParams({
              title: post.title,
              date: post.published_at || post.created_at,
              avatar: post.author?.avatar,
              name: post.author?.name,
              category: post.category?.name,
              readingTime: post.reading_time,
            })}`,
          width: 1200,
          height: 630,
        },
      ],
      locale: "en_US",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: post.category?.name
        ? `${post.title} - ${post.category.name}`
        : post.title || undefined,
      description: describePost(post),
    },
    // Drafts and private posts are only visible to staff; keep them out of search.
    robots: isPublic
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : { index: false, follow: false },
  };
}

export default async function DynamicPage(props: PageProps) {
  const { paths = [] } = await props.params;
  if (paths[0] === "api" || paths[0] === "_next") notFound();

  const post = await loadPost(paths);
  if (!post) notFound();

  // One URL per post: a wrong category segment redirects to the canonical one.
  const canonicalPath = getPostPath(post);
  if (withBasePath(`/${paths.join("/")}`) !== canonicalPath) {
    permanentRedirect(stripBasePath(canonicalPath));
  }

  const relatedPosts = await getRelatedPosts(post);
  // Sanitize and index headings on the server; the client gets safe HTML.
  const safeHtml = decodePostHtml(post.content);
  const content = {
    ...prepareHeadings(highlightCodeBlocks(safeHtml)),
    linkedPosts: await getLinkedPosts(safeHtml),
  };
  return <BlogPage post={post} content={content} relatedPosts={relatedPosts} />;
}

/**
 * Up to three other published posts, preferring the same category and
 * topping up with the most recent ones. Never blocks the article on failure.
 */
async function getRelatedPosts(post: PostForPath) {
  const related = new Map<number, PostSelect>();
  const collect = (candidates: PostSelect[]) => {
    for (const candidate of candidates) {
      if (candidate && candidate.id !== post.id && related.size < 3) {
        related.set(candidate.id, candidate);
      }
    }
  };

  try {
    if (post.category?.name) {
      const sameCategory = await getPosts({
        category: post.category.name,
        limit: 4,
      });
      collect(sameCategory.data as PostSelect[]);
    }
    if (related.size < 3) {
      const latest = await getPosts({ limit: 6 });
      collect(latest.data as PostSelect[]);
    }
  } catch (error) {
    console.error("Failed to load related posts:", error);
  }
  return [...related.values()];
}
