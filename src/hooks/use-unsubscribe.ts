"use client";
import { useMutation } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { unsubscribeFromNewsletter } from "@/src/services/newsletter";

/** The signed address from the email link, and the confirm action. */
export function useUnsubscribe() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const { mutate, isPending, isSuccess, isError } = useMutation({
    mutationFn: () => unsubscribeFromNewsletter(email, token),
  });
  return { email, hasLink: Boolean(email && token), confirm: () => mutate(), isPending, isDone: isSuccess, isError };
}
