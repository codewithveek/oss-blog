"use client";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { searchPosts } from "@/src/services/site";
import { useEditorPostManagerStore } from "@/src/state/editor-post-manager";
import { useDebouncedValue } from "./use-debounced-value";

/** Search for published posts to link from a post-card block, leaving out the post being edited. */
export function usePostPicker({ exclude = [] }: { exclude?: string[] } = {}) {
  const [input, setInput] = useState("");
  const query = useDebouncedValue(input.trim(), 300);
  const currentPostId = useEditorPostManagerStore((state) => state.activePost?.post_id);

  const { data, isFetching, isError } = useQuery({
    queryKey: ["post-picker", query],
    queryFn: () => searchPosts({ q: query, limit: 8 }),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const hidden = new Set([...exclude, currentPostId].filter(Boolean));
  const results = query
    ? (data?.data ?? []).filter(
        (post): post is NonNullable<typeof post> => !!post && !hidden.has(post.post_id)
      )
    : [];

  return {
    input,
    setInput,
    query,
    results,
    isSearching: isFetching || input.trim() !== query,
    isError,
  };
}
