"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { toast } from "sonner";
import {
  deleteModerationComment,
  listModerationComments,
  setModerationStatus,
  type ModerationComment,
} from "@/src/services/comments-admin";

export const MODERATION_TABS = ["pending", "approved", "disapproved", "all"] as const;

/** Comment moderation: status tabs, search, approve/hide/delete. */
export function useCommentModeration() {
  const queryClient = useQueryClient();
  const [params, setParams] = useQueryStates({
    status: parseAsStringLiteral(MODERATION_TABS).withDefault("pending"),
    q: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const [search, setSearch] = useState(params.q);
  const [pendingDelete, setPendingDelete] = useState<ModerationComment | null>(null);

  useEffect(() => {
    const value = search.trim();
    if (value === params.q) return;
    const timer = setTimeout(() => setParams({ q: value || null, page: 1 }), 350);
    return () => clearTimeout(timer);
  }, [search, params.q, setParams]);

  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: ["moderation", params],
    queryFn: () => listModerationComments(params),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["moderation"] });

  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "approved" | "disapproved" }) => setModerationStatus(id, status),
    onSuccess: (_, { status }) => {
      toast.success(status === "approved" ? "Comment approved" : "Comment hidden");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (comment: ModerationComment) => deleteModerationComment(comment.id),
    onSuccess: () => {
      toast.success("Comment deleted");
      setPendingDelete(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    comments: data?.data ?? [],
    counts: data?.counts ?? {},
    totalPages: data?.meta?.totalPages ?? 0,
    isLoading: isPending,
    isFetching,
    isError,
    tab: params.status,
    setTab: (status: (typeof MODERATION_TABS)[number]) => setParams({ status, page: 1 }),
    search,
    setSearch,
    page: params.page,
    setPage: (page: number) => setParams({ page }),
    approve: (id: number) => moderate.mutate({ id, status: "approved" }),
    hide: (id: number) => moderate.mutate({ id, status: "disapproved" }),
    busyId: moderate.isPending ? moderate.variables?.id : undefined,
    pendingDelete,
    askToDelete: setPendingDelete,
    cancelDelete: () => setPendingDelete(null),
    confirmDelete: () => pendingDelete && remove.mutate(pendingDelete),
    isDeleting: remove.isPending,
  };
}
