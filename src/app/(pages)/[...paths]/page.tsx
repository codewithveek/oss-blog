import { notFound } from "next/navigation";

import BlogPage from "@/src/app/components/blog";
import {
  defaultPermalinkPrefix,
  defaultPermalinkType,
  matchPermalink,
  permalinkFormats,
} from "@/src/utils/permalink";
import { getPostBySlug } from "@/src/lib/queries/post";
import { getPosts } from "@/src/lib/queries/posts";
import { prepareHeadings } from "@/src/lib/content/headings";
import { decodePostHtml } from "@/src/lib/content/sanitize";
import type { PostSelect } from "@/src/types";
import {
  shortenText,
  stripHtml,
  decodeAndSanitizeHtml,
  objectToQueryParams,
} from "@/src/utils";
import { ResolvingMetadata, Metadata } from "next";
import { getSiteUrl } from "@/src/utils/url";

interface PageProps {
  params: Promise<{
    paths?: string[];
  }>;
}

async function getData(path: string, firstSegment: string) {
  try {
    let post;
    if (defaultPermalinkType in permalinkFormats) {
      let match;
      if (
        defaultPermalinkType === "with_prefix" &&
        (await isAllowedPrefix(firstSegment))
      ) {
        match = matchPermalink(path, defaultPermalinkType, firstSegment);
      } else {
        match = matchPermalink(path, defaultPermalinkType);
      }
      if (match?.postname) {
        post = await getPostBySlug(match.postname);
      }
    }
    return post;
  } catch (error) {
    console.log(error);

    return null;
  }
}
function generatePostDescription(post: any) {
  const description = shortenText(
    post?.summary || stripHtml(decodeAndSanitizeHtml(post?.content || "")),
    200
  );
  return description;
}
export async function generateMetadata(props: PageProps, parent: ResolvingMetadata): Promise<Metadata> {
  const params = await props.params;
  const path = params.paths?.join("/") || "";
  const firstSegment = params.paths?.[0] || "";

  const post = await getData(path, firstSegment);

  const previousImages = (await parent).openGraph?.images || [];
  if (post) {
    return {
      title: post?.title,
      description: generatePostDescription(post),
      creator: post?.author?.name,
      authors: [{ name: post?.author?.name, url: getSiteUrl() }],
      category: post?.category?.name,
      openGraph: {
        images: [
          ...previousImages,
          {
            url:
              post?.featured_image?.url ||
              `/api/og?${objectToQueryParams({
                title: post?.title,
                date: post?.published_at
                  ? post?.published_at
                  : post?.created_at,
                avatar: post?.author?.avatar,
                name: post?.author?.name,
                category: post?.category?.name,
                readingTime: post?.reading_time,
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
        title: `${post?.title} - ${post?.category?.name}`,
        description: `${generatePostDescription(post)}`,
      },
      robots: {
        index: true,
        follow: true,
        nocache: false,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
        noimageindex: false,
        nositelinkssearchbox: false,
      },
    };
  }
  return {};
}
export default async function DynamicPage(props: PageProps) {
  const params = await props.params;
  const path = params.paths?.join("/") || "";
  const firstSegment = params.paths?.[0] || "";

  if (path.startsWith("api") || path.startsWith("_next")) {
    return null;
  }

  const post = await getData(path, firstSegment);
  if (post) {
    const relatedPosts = await getRelatedPosts(post);
    // Sanitize and index headings on the server; the client gets safe HTML.
    const content = prepareHeadings(decodePostHtml(post.content));
    return (
      <BlogPage post={post} content={content} relatedPosts={relatedPosts} />
    );
  }

  return notFound();
}
/**
 * Up to three other published posts, preferring the same category and
 * topping up with the most recent ones. Never blocks the article on failure.
 */
async function getRelatedPosts(post: NonNullable<PostSelect>) {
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

async function isAllowedPrefix(path: string) {
  return path === defaultPermalinkPrefix;
}
