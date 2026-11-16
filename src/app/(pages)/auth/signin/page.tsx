import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { SignInForm } from "@/src/components/auth/sign-in-form";
import { stripBasePath } from "@/src/lib/base-path";
import { getSafeCallbackUrl } from "@/src/lib/auth/callback-url";
import { getSession } from "@/src/lib/auth/next-auth";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function Page(props: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  if (await getSession()) {
    // Already signed in: continue to where they were heading.
    const { callbackUrl } = await props.searchParams;
    redirect(stripBasePath(getSafeCallbackUrl(callbackUrl)));
  }

  return (
    <AuthShell
      title="Log in to your account"
      description="Welcome back! Please enter your details."
    >
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
