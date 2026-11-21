"use client";
import Link from "next/link";
import { CircleCheckIcon, MailMinusIcon } from "lucide-react";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useUnsubscribe } from "@/src/hooks/use-unsubscribe";
import { Container } from "./container";

export function UnsubscribeScreen() {
  const { email, hasLink, confirm, isPending, isDone, isError } = useUnsubscribe();

  return (
    <Container className="flex justify-center py-20 lg:py-28">
      <div className="max-w-md text-center" aria-live="polite">
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-xl border bg-background shadow-xs [&_svg]:size-7">
          {isDone ? <CircleCheckIcon /> : <MailMinusIcon />}
        </div>
        {isDone ? (
          <>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">You&apos;re unsubscribed</h1>
            <p className="mt-3 text-muted-foreground">
              {email} won&apos;t receive the newsletter any more. Changed your mind?{" "}
              <Link href="/newsletter" className="font-semibold text-brand hover:underline">
                Subscribe again
              </Link>
              .
            </p>
          </>
        ) : !hasLink ? (
          <>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Unsubscribe link incomplete</h1>
            <p className="mt-3 text-muted-foreground">Use the unsubscribe link at the bottom of any newsletter email.</p>
          </>
        ) : (
          <>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Unsubscribe from the newsletter?</h1>
            <p className="mt-3 text-muted-foreground">
              <span className="font-semibold text-foreground">{email}</span> will stop receiving new articles by email.
            </p>
            {isError && (
              <p role="alert" className="mt-4 text-sm text-destructive">
                This link isn&apos;t valid. Use the link from your most recent email.
              </p>
            )}
            <div className="mt-8 flex justify-center gap-3">
              <Link href="/" className={buttonVariants({ variant: "outline" })}>
                Keep me subscribed
              </Link>
              <Button onClick={confirm} disabled={isPending}>
                {isPending ? "Unsubscribing…" : "Unsubscribe"}
              </Button>
            </div>
          </>
        )}
      </div>
    </Container>
  );
}
