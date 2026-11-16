"use client";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { getPostExcerpt } from "@/src/lib/content/post";
import type { LinkedPost } from "@/src/lib/queries/linked-posts";
import type { PostSelect } from "@/src/types";
import { generatePostUrl } from "@/src/utils";

/**
 * Posts for a post-card block in the editor, in the order given. Missing
 * posts are skipped. The ids are part of the cache key, so each block on a
 * page shows its own posts.
 */
export function useLinkedPosts(postIds: string[]) {
  const ids = postIds.filter(Boolean);
  return useQuery({
    queryKey: ["linked-posts", ids],
    enabled: ids.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const posts = await Promise.all(
        ids.map((id) =>
          axios
            .get<{ data: PostSelect }>(`/api/posts/${encodeURIComponent(id)}`)
            .then(({ data }) => data.data)
            .catch(() => null)
        )
      );
      return posts
        .filter((post): post is NonNullable<PostSelect> => !!post)
        .map(
          (post): LinkedPost => ({
            title: post.title || "Untitled",
            url: generatePostUrl(post),
            excerpt: getPostExcerpt(post, 140),
            image: post.featured_image?.url
              ? { url: post.featured_image.url, alt: post.featured_image.alt_text || "" }
              : null,
          })
        );
    },
  });
}
