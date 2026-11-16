"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  subscribeToNewsletter,
  type SubscribeResult,
} from "@/src/services/newsletter";

export type NewsletterSignupStatus = SubscribeResult | "error";

/** Form state and submission for a newsletter signup field. */
export function useNewsletterSignup() {
  const [email, setEmailValue] = useState("");
  const [status, setStatus] = useState<NewsletterSignupStatus | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: subscribeToNewsletter,
    onSuccess: (result) => {
      setStatus(result);
      if (result === "subscribed") setEmailValue("");
    },
    onError: () => setStatus("error"),
  });

  return {
    email,
    status,
    isPending,
    /** Updates the field and clears any previous result message. */
    setEmail: (value: string) => {
      setEmailValue(value);
      setStatus(null);
    },
    submit: () => {
      const address = email.trim().toLowerCase();
      if (address) mutate(address);
    },
  };
}
