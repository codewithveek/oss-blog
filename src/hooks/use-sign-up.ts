"use client";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { withBasePath } from "@/src/lib/base-path";
import { registerAccount, sendVerificationEmail } from "@/src/services/auth";

/** Creates a password account, sends the verification email, then explains what's next. */
export function useSignUp() {
  const router = useRouter();

  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: async (input: { name: string; email: string; password: string }) => {
      const email = input.email.trim().toLowerCase();
      await registerAccount({ ...input, name: input.name.trim(), email });
      // The account exists now; a failed email can be resent from the next screen.
      await sendVerificationEmail(email).catch(() => undefined);
      return email;
    },
    onSuccess: (email) => {
      router.push(`/auth/verify?email=${encodeURIComponent(email)}&sent=1`);
    },
  });

  return {
    submit: mutate,
    isPending,
    error: error?.message ?? null,
    clearError: reset,
    signUpWithGoogle: () => signIn("google", { callbackUrl: withBasePath("/") }),
  };
}
