import Link from "next/link";
import { buttonVariants } from "@/src/components/ui/button";
import type { PostSelect } from "@/src/types";
import { Container } from "../container";
import { PostGrid } from "../post-card";

/** "Related content" band shown under an article. */
export function RelatedPosts({
  posts,
  categoryName,
  categorySlug,
}: {
  posts: PostSelect[];
  categoryName?: string | null;
  categorySlug?: string | null;
}) {
  if (!posts.length) return null;
  const viewAllHref = categorySlug ? `/category/${categorySlug}` : "/articles";

  return (
    <section aria-labelledby="related-heading" className="border-t py-16 lg:py-24">
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2
              id="related-heading"
              className="font-heading text-2xl font-semibold text-foreground sm:text-3xl"
            >
              Related content
            </h2>
            <p className="mt-3 text-lg text-muted-foreground">
              {categoryName
                ? `More articles on ${categoryName}.`
                : "More articles you might like."}
            </p>
          </div>
          <Link href={viewAllHref} className={buttonVariants({ className: "self-start" })}>
            View all
          </Link>
        </div>
        <PostGrid posts={posts} className="mt-12" />
      </Container>
    </section>
  );
}
