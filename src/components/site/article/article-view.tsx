"use client";
import { useMemo } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { ContentRenderer } from "@/src/app/components/Renderers/ContentRenderer";
import { ViewTracker } from "@/src/app/components/ViewTracker";
import { Badge } from "@/src/components/ui/badge";
import { Input } from "@/src/components/ui/input";
import { useSiteConfig } from "@/src/context/SiteConfig";
import { useSearchForm } from "@/src/hooks/use-search-form";
import { prepareHeadings } from "@/src/lib/content/headings";
import { getPostImage } from "@/src/lib/content/post";
import type { PostSelect } from "@/src/types";
import { decodeAndSanitizeHtml, generatePostUrl } from "@/src/utils";
import { Container } from "../container";
import { NewsletterForm } from "../newsletter-form";
import { PostByline } from "../post-byline";
import { Comments } from "./comments";
import { RelatedPosts } from "./related-posts";
import { ShareBar } from "./share-bar";
import { TableOfContents } from "./table-of-contents";

/** Full article page: title block, cover, byline, sidebar and content. */
export function ArticleView({
  post,
  relatedPosts = [],
}: {
  post: NonNullable<PostSelect>;
  relatedPosts?: PostSelect[];
}) {
  const settings = useSiteConfig();
  const { html, headings } = useMemo(
    () => prepareHeadings(decodeAndSanitizeHtml(post.content || "")),
    [post.content]
  );
  // Deep sub-headings would crowd the sidebar; keep the top three levels.
  const tocHeadings = headings.filter((heading) => heading.level <= 3);

  return (
    <>
      {settings.localPostAnalytics?.enabled && <ViewTracker postId={post.id} />}

      <article>
        <Container className="pt-10 lg:pt-20">
          <header className="mx-auto max-w-3xl lg:text-center">
            {post.category && (
              <Link
                href={`/category/${post.category.slug}`}
                className="rounded-sm text-sm font-semibold text-brand outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 lg:text-base"
              >
                {post.category.name}
              </Link>
            )}
            <h1 className="mt-3 font-heading text-3xl leading-tight font-semibold text-balance text-foreground sm:text-4xl lg:text-5xl lg:leading-[1.15]">
              {post.title}
            </h1>
            {post.summary && (
              <p className="mt-4 text-lg text-pretty text-muted-foreground lg:mt-6 lg:text-xl">
                {post.summary}
              </p>
            )}
          </header>

          <PostByline post={post} className="mt-8 lg:hidden" />

          <div className="mt-8 aspect-3/2 overflow-hidden bg-muted lg:mt-16 lg:aspect-[2/1]">
            {/* eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary user-configured hosts */}
            <img
              src={getPostImage(post, { w: 1600, h: 800 })}
              alt={post.featured_image?.alt_text || ""}
              fetchPriority="high"
              className="size-full object-cover"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 lg:mt-8">
            <PostByline post={post} className="hidden lg:flex" />
            <ShareBar url={generatePostUrl(post)} title={post.title || ""} />
          </div>

          <div className="mt-10 gap-16 pb-16 lg:mt-12 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:pb-24">
            <aside className="hidden lg:block">
              <div className="sticky top-[calc(var(--header-height)+2rem)] flex max-h-[calc(100dvh-var(--header-height)-4rem)] flex-col gap-8 overflow-y-auto pr-1 pb-1">
                <ArticleSearch />
                <TableOfContents headings={tocHeadings} />
                <div className="border-t pt-8">
                  <h2 className="text-sm font-semibold text-subtle-foreground">
                    Sign up to our newsletter
                  </h2>
                  <NewsletterForm layout="stacked" className="mt-3" />
                </div>
              </div>
            </aside>

            <div className="min-w-0 max-w-[45rem]">
              <ContentRenderer content={html} />

              {post.tags?.length > 0 && (
                <ul className="mt-10 flex flex-wrap gap-2 border-t pt-6">
                  {post.tags.map((tag) => (
                    <li key={tag.id}>
                      <Badge variant="secondary" className="h-7 px-3 text-sm">
                        {tag.name}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}

              {post.allow_comments && <Comments postId={post.post_id} />}
            </div>
          </div>
        </Container>
      </article>

      <RelatedPosts
        posts={relatedPosts}
        categoryName={post.category?.name}
        categorySlug={post.category?.slug}
      />
    </>
  );
}

function ArticleSearch() {
  const { query, setQuery, submit } = useSearchForm();

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-subtle-foreground"
      />
      <Input
        type="search"
        aria-label="Search articles"
        placeholder="Search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="pl-11"
      />
    </form>
  );
}
