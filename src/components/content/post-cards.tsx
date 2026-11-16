import type { LinkedPost } from "@/src/lib/queries/linked-posts";
import { cn } from "@/src/lib/utils";

/**
 * "Read next" block inside an article: compact links to other posts.
 * Posts are resolved before rendering; missing or unpublished ones are
 * simply not passed in.
 */
export function PostCards({
  title,
  posts,
  className,
  onNavigate,
}: {
  title?: string;
  posts: LinkedPost[];
  className?: string;
  /** Lets the editor stop navigation while editing. */
  onNavigate?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  if (!posts.length) return null;

  return (
    <aside className={cn("my-8 rounded-xl border bg-surface p-4 sm:p-5", className)}>
      <p className="m-0 text-sm font-semibold text-subtle-foreground">
        {title || "Read next"}
      </p>
      <ul className="m-0 mt-3 list-none space-y-2 p-0">
        {posts.map((post) => (
          <li key={post.url} className="m-0 p-0">
            <a
              href={post.url}
              onClick={onNavigate}
              className="group flex items-center gap-4 rounded-lg p-2 text-foreground no-underline outline-none transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {post.image?.url && (
                // eslint-disable-next-line @next/next/no-img-element -- images come from arbitrary hosts
                <img
                  src={post.image.url}
                  alt=""
                  loading="lazy"
                  className="m-0 size-16 shrink-0 rounded-md object-cover sm:size-20"
                />
              )}
              <span className="min-w-0">
                <span className="block font-heading font-semibold group-hover:underline">
                  {post.title}
                </span>
                <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
                  {post.excerpt}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
