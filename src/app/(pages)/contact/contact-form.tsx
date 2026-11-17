"use client";
import { useId } from "react";
import { CircleCheckIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { useContactForm } from "@/src/hooks/use-site-forms";

export function ContactForm() {
  const id = useId();
  const { submit, isPending, sent, error, reset } = useContactForm();

  if (sent) {
    return (
      <div role="status" className="rounded-xl border bg-surface p-8 text-center">
        <CircleCheckIcon aria-hidden className="mx-auto size-8 text-success" />
        <h2 className="mt-4 font-heading text-xl font-semibold text-foreground">Message sent</h2>
        <p className="mt-2 text-muted-foreground">Thanks for writing. We&apos;ll reply by email.</p>
        <Button variant="outline" className="mt-6" onClick={reset}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        // Without this, pressing Enter reloaded the page and lost the message.
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        submit({
          name: String(form.get("name") ?? "").trim(),
          email: String(form.get("email") ?? "").trim(),
          message: String(form.get("message") ?? "").trim(),
        });
      }}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input id={`${id}-name`} name="name" autoComplete="name" required placeholder="Your name" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-email`}>Email</Label>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-message`}>Message</Label>
        <Textarea
          id={`${id}-message`}
          name="message"
          required
          rows={6}
          placeholder="How can we help?"
          className="min-h-36 bg-background px-3.5 py-3 shadow-xs md:text-base"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isPending}>
        {isPending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
