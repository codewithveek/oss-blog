"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createComment, fetchComments } from "@/src/services/comments";
import { useAuth } from "./useAuth";

const DRAFT_KEY = "penstack:comment";

/**
 * Comment thread and composer for a post.
 *
 * Signed-out visitors can still write: on submit the draft is stored and
 * `needsSignIn` turns true so the caller can prompt them; the draft is
 * restored when they return.
 */
export function useComments(postId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["comments", postId];
  const [draft, setDraft] = useState(() => {
    if (typeof window === "undefined") return "";
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) localStorage.removeItem(DRAFT_KEY);
    return saved || "";
  });
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const { data: comments = [], isPending: isLoading } = useQuery({
    queryKey,
    queryFn: () => fetchComments(postId),
  });

  const { mutate, isPending: isPosting } = useMutation({
    mutationFn: (content: string) => createComment(postId, content),
    onSuccess: (status) => {
      setDraft("");
      toast.success(status === "pending" ? "Thanks! Your comment will appear once it's approved." : "Comment posted");
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(error.message),
  });

  function submit() {
    const content = draft.trim();
    if (!content) return;
    if (!user) {
      localStorage.setItem(DRAFT_KEY, content);
      setNeedsSignIn(true);
      return;
    }
    mutate(content);
  }

  return {
    comments,
    isLoading,
    draft,
    setDraft,
    submit,
    isPosting,
    canSubmit: draft.trim().length > 0 && !isPosting,
    needsSignIn,
    dismissSignIn: () => setNeedsSignIn(false),
  };
}
