"use client";
import { useMutation } from "@tanstack/react-query";
import { signIn } from "next-auth/react";
import { withBasePath } from "@/src/lib/base-path";
import { registerAccount } from "@/src/services/auth";

/** Creates a password account and signs it in. Email verification is disabled. */
export function useSignUp() {
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: async (input: { name: string; email: string; password: string }) => {
      const email = input.email.trim().toLowerCase();
      const password = input.password;
      await registerAccount({ ...input, name: input.name.trim(), email });
      const result = await signIn("credentials", {
        emailOrUsername: email,
        password,
        redirect: false,
        callbackUrl: withBasePath("/"),
      });
      if (result?.error) {
        throw new Error("Account created, but sign-in failed. Try logging in.");
      }
      return result?.url || withBasePath("/");
    },
    onSuccess: (url) => {
      window.location.assign(url);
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
