"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { getSafeCallbackUrl } from "@/src/lib/auth/callback-url";
import { AUTH_MESSAGES, describeAuthError } from "@/src/lib/auth/messages";

/**
 * Email-or-username and password sign-in, plus Google. Errors arriving in
 * the URL (from a failed Google sign-in) are shown as well.
 *
 * `callbackUrl` overrides the one in the URL, e.g. when signing in from a
 * dialog that should return to the current page.
 */
export function useCredentialsSignIn(callbackUrl?: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [dismissedUrlError, setDismissedUrlError] = useState(false);

  const destination = getSafeCallbackUrl(
    callbackUrl ?? searchParams.get("callbackUrl"),
    typeof window === "undefined" ? undefined : window.location.origin
  );
  const urlError = dismissedUrlError ? null : describeAuthError(searchParams.get("error"));

  async function submit(identifier: string, password: string) {
    setIsPending(true);
    setError(null);
    setDismissedUrlError(true);
    const login = identifier.trim().toLowerCase();

    const result = await signIn("credentials", {
      emailOrUsername: login,
      password,
      redirect: false,
      callbackUrl: destination,
    });

    if (result?.error) {
      setIsPending(false);
      if (result.error === AUTH_MESSAGES.unverifiedEmail) {
        router.push(`/auth/verify?email=${encodeURIComponent(login)}`);
        return;
      }
      setError(describeAuthError(result.error));
      return;
    }
    // Full navigation so every part of the page sees the new session.
    window.location.assign(result?.url || destination);
  }

  function signInWithGoogle() {
    setDismissedUrlError(true);
    return signIn("google", { callbackUrl: destination });
  }

  return {
    submit,
    signInWithGoogle,
    isPending,
    error: error ?? urlError,
  };
}
