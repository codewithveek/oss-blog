"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { toast } from "sonner";
import { listSubscribers, sendPostToSubscribers } from "@/src/services/newsletter-admin";
import { usePosts } from "./index";

export const SUBSCRIBER_FILTERS = ["subscribed", "unsubscribed"] as const;

/** Newsletter screen: subscriber list plus sending an article to everyone. */
export function useNewsletterAdmin() {
  const [params, setParams] = useQueryStates({
    status: parseAsStringLiteral(SUBSCRIBER_FILTERS).withDefault("subscribed"),
    q: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const [search, setSearch] = useState(params.q);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const value = search.trim();
    if (value === params.q) return;
    const timer = setTimeout(() => setParams({ q: value || null, page: 1 }), 350);
    return () => clearTimeout(timer);
  }, [search, params.q, setParams]);

  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: ["subscribers", params],
    queryFn: () => listSubscribers({ search: params.q, status: params.status, page: params.page }),
    placeholderData: keepPreviousData,
  });

  // Recent published posts to choose from when sending.
  const { posts: recentPosts = [] } = usePosts({ limit: 20, canFetch: sending });

  const send = useMutation({
    mutationFn: ({ postId, subject }: { postId: string; subject?: string }) => sendPostToSubscribers(postId, subject),
    onSuccess: (result) => {
      if (result.failed) toast.warning(`${result.message}. ${result.failed} failed.`);
      else toast.success(result.message);
      setSending(false);
    },
  });

  return {
    subscribers: data?.data ?? [],
    total: data?.meta?.total ?? 0,
    totalPages: data?.meta?.totalPages ?? 0,
    isLoading: isPending,
    isFetching,
    isError,
    status: params.status,
    setStatus: (status: (typeof SUBSCRIBER_FILTERS)[number]) => setParams({ status, page: 1 }),
    search,
    setSearch,
    page: params.page,
    setPage: (page: number) => setParams({ page }),
    sending,
    openSend: () => setSending(true),
    closeSend: () => {
      setSending(false);
      send.reset();
    },
    recentPosts: recentPosts.filter(Boolean),
    sendPost: (postId: string, subject?: string) => send.mutate({ postId, subject }),
    isSending: send.isPending,
    sendError: send.error?.message ?? null,
  };
}
