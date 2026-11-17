"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheckIcon, LoaderCircleIcon, MailXIcon } from "lucide-react";
import { Container } from "@/src/components/site/container";
import { buttonVariants } from "@/src/components/ui/button";
import { useNewsletterConfirmation } from "@/src/hooks/use-site-forms";

const content = {
  confirming: {
    icon: <LoaderCircleIcon className="animate-spin motion-reduce:animate-none" />,
    title: "Confirming your subscription…",
    body: "This only takes a moment.",
  },
  confirmed: {
    icon: <CircleCheckIcon />,
    title: "You're subscribed",
    body: "Thanks for confirming. New articles will arrive in your inbox.",
  },
  invalid: {
    icon: <MailXIcon />,
    title: "This link has expired",
    body: "The confirmation link is invalid or was already used. Subscribe again to get a fresh one.",
  },
  missing: {
    icon: <MailXIcon />,
    title: "Confirmation link incomplete",
    body: "Open the latest email we sent and use its confirm button.",
  },
} as const;

export default function NewsletterConfirm() {
  const status = useNewsletterConfirmation(useSearchParams().get("token"));
  const { icon, title, body } = content[status];

  return (
    <Container className="flex justify-center py-20 lg:py-28">
      <div className="max-w-md text-center" aria-live="polite">
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-xl border bg-background shadow-xs [&_svg]:size-7">
          {icon}
        </div>
        <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-3 text-muted-foreground">{body}</p>
        {status !== "confirming" && (
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/articles" className={buttonVariants()}>
              Read the latest articles
            </Link>
            {status !== "confirmed" && (
              <Link href="/newsletter" className={buttonVariants({ variant: "outline" })}>
                Subscribe again
              </Link>
            )}
          </div>
        )}
      </div>
    </Container>
  );
}
