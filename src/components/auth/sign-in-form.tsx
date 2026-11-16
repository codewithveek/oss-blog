"use client";
import { useId } from "react";
import Link from "next/link";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useAuthProviders } from "@/src/hooks/use-auth-providers";
import { useCredentialsSignIn } from "@/src/hooks/use-credentials-sign-in";
import { AuthDivider, AuthError } from "./auth-shell";
import { GoogleButton } from "./google-button";
import { PasswordInput } from "./password-input";

/**
 * Google first (one click), then email or username and password.
 * `callbackUrl` sets where to land afterwards; by default the URL's
 * ?callbackUrl= or the home page.
 */
export function SignInForm({
  callbackUrl,
  showSignUpLink = true,
}: {
  callbackUrl?: string;
  showSignUpLink?: boolean;
}) {
  const id = useId();
  const providers = useAuthProviders();
  const { submit, signInWithGoogle, isPending, error } = useCredentialsSignIn(callbackUrl);

  return (
    <div>
      {providers.google && (
        <>
          <GoogleButton onClick={signInWithGoogle} disabled={isPending} />
          <AuthDivider />
        </>
      )}

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          submit(String(form.get("login") ?? ""), String(form.get("password") ?? ""));
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-login`}>Email or username</Label>
          <Input
            id={`${id}-login`}
            name="login"
            autoComplete="username"
            placeholder="you@example.com"
            required
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-password`}>Password</Label>
          <PasswordInput
            id={`${id}-password`}
            name="password"
            autoComplete="current-password"
            required
          />
        </div>

        <AuthError>{error}</AuthError>

        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      {showSignUpLink && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/auth/signup" className="font-semibold text-brand hover:underline">
            Sign up
          </Link>
        </p>
      )}
    </div>
  );
}
