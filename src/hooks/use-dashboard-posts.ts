"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { toast } from "sonner";
import {
  deletePost,
  restorePost,
  listDashboardPosts,
  type PostSort,
  type PostStatusFilter,
} from "@/src/services/posts-admin";
import type { PostSelect } from "@/src/types";

export const POST_STATUS_FILTERS = ["all", "published", "draft", "deleted"] as const satisfies readonly PostStatusFilter[];
export const POST_SORTS = ["recent", "published_at", "popular"] as const satisfies readonly PostSort[];
const PAGE_SIZE = 20;

/** Dashboard posts list: URL-backed filters, debounced search, deletion. */
export function useDashboardPosts() {
  const queryClient = useQueryClient();
  const [params, setParams] = useQueryStates({
    q: parseAsString.withDefault(""),
    status: parseAsStringLiteral(POST_STATUS_FILTERS).withDefault("all"),
    sort: parseAsStringLiteral(POST_SORTS).withDefault("recent"),
    page: parseAsInteger.withDefault(1),
  });
  const [search, setSearch] = useState(params.q);
  const [pendingDelete, setPendingDelete] = useState<NonNullable<PostSelect> | null>(null);

  useEffect(() => {
    const value = search.trim();
    if (value === params.q) return;
    const timer = setTimeout(() => setParams({ q: value || null, page: 1 }), 350);
    return () => clearTimeout(timer);
  }, [search, params.q, setParams]);

  const queryKey = ["dashboard-posts", params];
  const { data, isPending, isFetching, isError } = useQuery({
    queryKey,
    queryFn: () =>
      listDashboardPosts({
        q: params.q,
        status: params.status,
        sortBy: params.sort,
        page: params.page,
        limit: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const { mutate: confirmDelete, isPending: isDeleting } = useMutation({
    mutationFn: () => deletePost(pendingDelete!.post_id),
    onSuccess: () => {
      toast.success("Post moved to Deleted");
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ["dashboard-posts"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const { mutate: restore } = useMutation({
    mutationFn: (postId: string) => restorePost(postId),
    onSuccess: () => {
      toast.success("Post restored as a draft");
      queryClient.invalidateQueries({ queryKey: ["dashboard-posts"] });
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    restore,
    posts: (data?.data ?? []).filter(Boolean) as NonNullable<PostSelect>[],
    total: data?.meta?.total ?? 0,
    totalPages: data?.meta?.totalPages ?? 0,
    isLoading: isPending,
    isFetching,
    isError,
    search,
    setSearch,
    status: params.status,
    setStatus: (status: PostStatusFilter) => setParams({ status, page: 1 }),
    sort: params.sort,
    setSort: (sort: PostSort) => setParams({ sort, page: 1 }),
    page: params.page,
    setPage: (page: number) => setParams({ page }),
    pendingDelete,
    askToDelete: setPendingDelete,
    cancelDelete: () => setPendingDelete(null),
    confirmDelete: () => confirmDelete(),
    isDeleting,
  };
}
