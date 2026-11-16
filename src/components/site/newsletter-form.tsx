"use client";
import { useId } from "react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import {
  useNewsletterSignup,
  type NewsletterSignupStatus,
} from "@/src/hooks/use-newsletter-signup";
import { cn } from "@/src/lib/utils";

const messages: Record<NewsletterSignupStatus, string> = {
  subscribed: "Almost there. Check your inbox to confirm your subscription.",
  already: "You're already subscribed. Thanks for reading.",
  error: "We couldn't subscribe you. Please try again.",
};

/**
 * Newsletter signup. `stacked` puts the button under the field (sidebars);
 * `inline` puts them side by side (footer, wide sections).
 */
export function NewsletterForm({
  layout = "inline",
  className,
}: {
  layout?: "inline" | "stacked";
  className?: string;
}) {
  const inputId = useId();
  const { email, setEmail, status, isPending, submit } = useNewsletterSignup();

  return (
    <form
      className={cn("w-full", className)}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div
        className={cn(
          "flex gap-3",
          layout === "stacked" ? "flex-col" : "flex-col sm:flex-row"
        )}
      >
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <Input
          id={inputId}
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={layout === "inline" ? "sm:w-64" : undefined}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? "Subscribing…" : "Subscribe"}
        </Button>
      </div>
      <p
        role="status"
        className={cn(
          "mt-2 text-sm empty:hidden",
          status === "error" ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {status ? messages[status] : ""}
      </p>
    </form>
  );
}
