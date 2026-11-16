import Link from "next/link";
import { getPostExcerpt, getPostImage } from "@/src/lib/content/post";
import type { FeaturedPostType } from "@/src/types";
import { generatePostUrl } from "@/src/utils";
import { PostByline } from "./post-byline";

/** Large lead story: cover beside the category, title, excerpt and byline. */
export function FeaturedPost({ post }: { post: FeaturedPostType }) {
  if (!post) return null;

  return (
    <article className="group relative grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <div className="aspect-3/2 overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary user-configured hosts */}
        <img
          src={getPostImage(post, { w: 1200, h: 800 })}
          alt={post.featured_image?.alt_text || ""}
          fetchPriority="high"
          className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <div>
        {post.category?.name && (
          <p className="text-sm font-semibold text-brand">
            {post.category.name}
          </p>
        )}
        <h2 className="mt-3 font-heading text-2xl leading-tight font-semibold text-balance text-foreground sm:text-3xl lg:text-4xl">
          <Link
            href={generatePostUrl(post)}
            className="outline-none after:absolute after:inset-0 group-hover:underline focus-visible:underline"
          >
            {post.title}
          </Link>
        </h2>
        <p className="mt-4 line-clamp-3 text-lg text-muted-foreground">
          {getPostExcerpt(post, 220)}
        </p>
        <PostByline post={post} className="mt-8" />
      </div>
    </article>
  );
}
