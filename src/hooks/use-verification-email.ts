"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { sendVerificationEmail, verifyEmailToken } from "@/src/services/auth";

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Resending the verification email, with a cooldown so the button can't be
 * hammered. `alreadySent` starts the cooldown when the previous screen has
 * just sent one.
 */
export function useResendVerification(email: string, alreadySent = false) {
  const [secondsLeft, setSecondsLeft] = useState(alreadySent ? RESEND_COOLDOWN_SECONDS : 0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const { mutate, isPending, isSuccess, error } = useMutation({
    mutationFn: () => sendVerificationEmail(email),
    onSuccess: () => setSecondsLeft(RESEND_COOLDOWN_SECONDS),
  });

  return {
    resend: () => mutate(),
    isPending,
    sent: isSuccess,
    error: error?.message ?? null,
    secondsLeft,
    canResend: !!email && !isPending && secondsLeft <= 0,
  };
}

export type VerificationStatus = "missing" | "verifying" | "verified" | "invalid";

/** Confirms the token from a verification link. */
export function useEmailVerification(token: string | null) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["verify-email", token],
    queryFn: () => verifyEmailToken(token!),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  });

  let status: VerificationStatus = "verifying";
  if (!token) status = "missing";
  else if (isError || data === false) status = "invalid";
  else if (data === true) status = "verified";
  else if (isPending) status = "verifying";
  return status;
}
