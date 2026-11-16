"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeftIcon,
  CircleCheckIcon,
  CircleXIcon,
  LoaderCircleIcon,
  MailIcon,
} from "lucide-react";
import { buttonVariants } from "@/src/components/ui/button";
import {
  useEmailVerification,
  useResendVerification,
} from "@/src/hooks/use-verification-email";
import { AuthError, AuthShell } from "./auth-shell";

function BackToSignIn() {
  return (
    <Link
      href="/auth/signin"
      className="inline-flex items-center gap-2 font-semibold text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" />
      Back to log in
    </Link>
  );
}

/** After signing up, or when an unverified account tries to log in. */
export function CheckEmailScreen() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const { resend, isPending, sent, error, secondsLeft, canResend } =
    useResendVerification(email, searchParams.get("sent") === "1");

  return (
    <AuthShell
      icon={<MailIcon />}
      title="Check your email"
      description={
        email ? (
          <>
            We sent a verification link to{" "}
            <span className="font-semibold text-foreground">{email}</span>. It
            expires in 15 minutes.
          </>
        ) : (
          "We sent you a verification link. It expires in 15 minutes."
        )
      }
      footer={<BackToSignIn />}
    >
      <div className="space-y-4 text-center text-sm text-muted-foreground">
        <p>
          Didn&apos;t get it? Check your spam folder, or{" "}
          {secondsLeft > 0 ? (
            <span>resend in {secondsLeft}s</span>
          ) : (
            <button
              type="button"
              onClick={resend}
              disabled={!canResend}
              className="font-semibold text-brand hover:underline disabled:opacity-60"
            >
              {isPending ? "sending…" : "send it again"}
            </button>
          )}
          .
        </p>
        {sent && secondsLeft > 0 && (
          <p role="status" className="text-success">
            A new link is on its way.
          </p>
        )}
        <AuthError>{error}</AuthError>
      </div>
    </AuthShell>
  );
}

/** Landing page for the link in the verification email. */
export function VerifyEmailScreen() {
  const token = useSearchParams().get("token");
  const status = useEmailVerification(token);

  if (status === "verifying") {
    return (
      <AuthShell
        icon={<LoaderCircleIcon className="animate-spin motion-reduce:animate-none" />}
        title="Verifying your email…"
        description="This only takes a moment."
      />
    );
  }

  if (status === "verified") {
    return (
      <AuthShell
        icon={<CircleCheckIcon />}
        title="Email verified"
        description="Your account is ready. Log in to start commenting."
      >
        <Link href="/auth/signin" className={buttonVariants({ size: "lg", className: "w-full" })}>
          Continue to log in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon={<CircleXIcon />}
      title={status === "missing" ? "Verification link incomplete" : "Link expired"}
      description={
        status === "missing"
          ? "This link is missing its code. Open the latest email we sent and use its button."
          : "This verification link is invalid or has expired. Log in and we'll offer to send a new one."
      }
      footer={<BackToSignIn />}
    />
  );
}
