import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/src/components/auth/auth-shell";
import { SignUpForm } from "@/src/components/auth/sign-up-form";
import { getSession } from "@/src/lib/auth/next-auth";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Page() {
  if (await getSession()) redirect("/");

  return (
    <AuthShell
      title="Create an account"
      description="Join to comment on articles and get new posts by email."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/auth/signin" className="font-semibold text-brand hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
