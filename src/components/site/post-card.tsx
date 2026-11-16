import Link from "next/link";
import { Skeleton } from "@/src/components/ui/skeleton";
import { getPostExcerpt, getPostImage } from "@/src/lib/content/post";
import { cn } from "@/src/lib/utils";
import type { PostSelect } from "@/src/types";
import { generatePostUrl } from "@/src/utils";
import { PostByline } from "./post-byline";

/**
 * Article teaser: cover, category, title, excerpt and byline. The title link
 * stretches over the whole card so the entire teaser is one click target.
 */
export function PostCard({
  post,
  showAuthor = true,
  className,
}: {
  post: PostSelect;
  showAuthor?: boolean;
  className?: string;
}) {
  if (!post) return null;

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="aspect-3/2 overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary user-configured hosts */}
        <img
          src={getPostImage(post, { w: 768, h: 512 })}
          alt={post.featured_image?.alt_text || ""}
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <div className="flex flex-1 flex-col pt-5">
        {post.category?.name && (
          <p className="text-sm font-semibold text-brand">
            {post.category.name}
          </p>
        )}
        <h3 className="mt-2 font-heading text-lg leading-7 font-semibold text-foreground">
          <Link
            href={generatePostUrl(post)}
            className="outline-none after:absolute after:inset-0 group-hover:underline focus-visible:underline"
          >
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-base text-muted-foreground">
          {getPostExcerpt(post)}
        </p>
        {showAuthor && <PostByline post={post} className="mt-6" />}
      </div>
    </article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden>
      <Skeleton className="aspect-3/2 rounded-none" />
      <Skeleton className="mt-5 h-4 w-20" />
      <Skeleton className="mt-3 h-6 w-4/5" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-2/3" />
      <div className="mt-6 flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
    </div>
  );
}

/** Responsive grid of post cards with loading and empty states. */
export function PostGrid({
  posts,
  loading,
  showAuthor,
  emptyMessage = "No articles yet. Check back soon.",
  className,
}: {
  posts: PostSelect[] | undefined;
  loading?: boolean;
  showAuthor?: boolean;
  emptyMessage?: string;
  className?: string;
}) {
  if (!loading && !posts?.length) {
    return (
      <p className="rounded-lg border border-dashed py-16 text-center text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3",
        className
      )}
    >
      {loading
        ? Array.from({ length: 6 }, (_, index) => (
            <PostCardSkeleton key={index} />
          ))
        : posts?.map((post) => (
            <PostCard key={post?.id} post={post} showAuthor={showAuthor} />
          ))}
    </div>
  );
}
