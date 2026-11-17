import { BellIcon, MailCheckIcon, UndoIcon } from "lucide-react";
import { Container } from "@/src/components/site/container";
import { NewsletterForm } from "@/src/components/site/newsletter-form";
import { PostGrid } from "@/src/components/site/post-card";
import type { PostSelect } from "@/src/types";

const promises = [
  { icon: BellIcon, text: "New articles as soon as they're published" },
  { icon: MailCheckIcon, text: "Only what we publish. No ads, no sharing your email" },
  { icon: UndoIcon, text: "Unsubscribe from any email in one click" },
];

/**
 * Newsletter signup. Shows the blog's own name and description and its
 * latest articles; no invented testimonials or subscriber counts.
 */
export function NewsletterPage({
  siteName,
  description,
  recentPosts,
}: {
  siteName: string;
  description?: string | null;
  recentPosts: PostSelect[];
}) {
  return (
    <Container className="py-12 lg:py-20">
      <section className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold text-brand lg:text-base">Newsletter</p>
        <h1 className="mt-3 font-heading text-3xl leading-tight font-semibold text-balance text-foreground sm:text-4xl lg:text-5xl">
          Get {siteName} in your inbox
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground lg:text-xl">
          {description || "New articles delivered by email, as soon as they're out."}
        </p>
        <NewsletterForm className="mx-auto mt-8 max-w-md [&>div]:justify-center" />
        <ul className="mx-auto mt-8 grid max-w-md gap-3 text-left text-sm text-muted-foreground">
          {promises.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <Icon aria-hidden className="size-5 shrink-0 text-brand" />
              {text}
            </li>
          ))}
        </ul>
      </section>

      {recentPosts.length > 0 && (
        <section aria-labelledby="recent-heading" className="mt-20 border-t pt-12">
          <h2 id="recent-heading" className="font-heading text-2xl font-semibold text-foreground">
            What you&apos;ll get
          </h2>
          <p className="mt-2 text-muted-foreground">Our most recent articles.</p>
          <PostGrid posts={recentPosts} className="mt-8" />
        </section>
      )}
    </Container>
  );
}
