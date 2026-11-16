"use client";
import { useId } from "react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useAuthProviders } from "@/src/hooks/use-auth-providers";
import { useSignUp } from "@/src/hooks/use-sign-up";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/auth/password";
import { AuthDivider, AuthError } from "./auth-shell";
import { GoogleButton } from "./google-button";
import { PasswordInput } from "./password-input";

export function SignUpForm() {
  const id = useId();
  const providers = useAuthProviders();
  const { submit, signUpWithGoogle, isPending, error, clearError } = useSignUp();

  return (
    <div>
      {providers.google && (
        <>
          <GoogleButton
            label="Sign up with Google"
            onClick={signUpWithGoogle}
            disabled={isPending}
          />
          <AuthDivider />
        </>
      )}

      <form
        className="space-y-5"
        onChange={() => error && clearError()}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          submit({
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            placeholder="Your name"
            required
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-email`}>Email</Label>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-password`}>Password</Label>
          <PasswordInput
            id={`${id}-password`}
            name="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            aria-describedby={`${id}-password-hint`}
            required
          />
          <p id={`${id}-password-hint`} className="text-sm text-muted-foreground">
            Must be at least {MIN_PASSWORD_LENGTH} characters.
          </p>
        </div>

        <AuthError>{error}</AuthError>

        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </div>
  );
}
