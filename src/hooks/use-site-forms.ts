"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { confirmNewsletterSubscription, sendContactMessage } from "@/src/services/site";

/** Contact form submission. `sent` stays true until the form is reset. */
export function useContactForm() {
  const { mutate, isPending, isSuccess, error, reset } = useMutation({
    mutationFn: sendContactMessage,
  });
  return {
    submit: mutate,
    isPending,
    sent: isSuccess,
    error: error?.message ?? null,
    reset,
  };
}

export type NewsletterConfirmStatus = "missing" | "confirming" | "confirmed" | "invalid";

/** Confirms a newsletter subscription token once. */
export function useNewsletterConfirmation(token: string | null): NewsletterConfirmStatus {
  const { data, isError } = useQuery({
    queryKey: ["newsletter-confirm", token],
    queryFn: () => confirmNewsletterSubscription(token!),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  });
  if (!token) return "missing";
  if (isError || data === false) return "invalid";
  return data ? "confirmed" : "confirming";
}
