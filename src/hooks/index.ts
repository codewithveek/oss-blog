"use client";
import { useState, useCallback, useMemo } from "react";
import { PostInsert, PostSelect, UserSelect } from "@/src/types";
import TurndownService from "turndown";
import { useQuery } from "@tanstack/react-query";
import { objectToQueryParams } from "../utils";
import axios from "axios";

export function useHTMLToMarkdownConverter() {
  const [html, setHtml] = useState("");
  const turndownService = useMemo(() => {
    const service = new TurndownService();
    service.addRule("heading", {
      filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
      replacement(content, node) {
        const hLevel = +node.nodeName.charAt(1);
        const hPrefix = "#".repeat(hLevel);
        return `\n${hPrefix} ${content}\n`;
      },
    });
    service.addRule("paragraph", {
      filter: "p",
      replacement(content) {
        return `\n${content}\n`;
      },
    });
    return service;
  }, []);
  const markdown = useMemo(() => (html ? turndownService.turndown(html) : ""), [html, turndownService]);

  const updateHtml = useCallback(
    (newHtml: string) => {
      setHtml(newHtml);
      return turndownService.turndown(newHtml);
    },
    [turndownService]
  );

  return { markdown, updateHtml };
}

interface UsePostsProps {
  status?: PostInsert["status"] | "all";
  limit?: number;
  page?: number;
  access?: "dashboard";
  sortBy?: "created_at" | "published_at" | "recent" | "popular";
  sortOrder?: "desc" | "asc";
  category?: string;canFetch?:boolean;initialData?:PostSelect[]
}
export function usePosts({
  status = "published",
  limit = 10,
  page = 1,
  sortBy,
  access,
  sortOrder,initialData,
  category,canFetch=true
}: UsePostsProps = {}) {
  const [params, setParams] = useState({
    status,
    limit,
    page,
    sortBy,
    access,
    sortOrder,
    category,canFetch
  });
  const {
    data: posts,
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["posts", params],initialData,
    queryFn: async () => {
      const { data } = await axios.get<{ data: PostSelect[] }>(
        `/api/posts?${objectToQueryParams(params)}`
      );
      return data.data;
    },
    staleTime: 1000 * 60 * 30,enabled:canFetch
  });

  const refetchPosts = async () => {
    await refetch();
  };
  const updateParams = useCallback((prop: UsePostsProps) => {
    setParams((prev) => ({ ...prev, ...prop }));
  }, []);
  return { posts, loading, error, refetchPosts, updateParams };
}
export function usePost(slug: string) {
  const {
    data: post,
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["POST", slug],
    queryFn: async () => {
      const { data } = await axios.get<{ data: PostSelect }>(
        `/api/posts/${slug}`
      );
      return data.data;
    },
    staleTime: 1000 * 60 * 30,
  });

  const refetchPost = async () => {
    await refetch();
  };

  return { post, loading, error, refetchPost };
}

type QueryParamValue = string | number | boolean | null;

interface QueryParams {
  [key: string]: QueryParamValue;
}
