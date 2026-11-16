import Link from "next/link";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/src/components/ui/avatar";
import {
  formatPostDate,
  getInitials,
  getPostIsoDate,
} from "@/src/lib/content/post";
import { cn } from "@/src/lib/utils";
import type { FeaturedPostType, PostSelect } from "@/src/types";

/** Author avatar and name over the date and reading time. */
export function PostByline({
  post,
  className,
}: {
  post: PostSelect | FeaturedPostType;
  className?: string;
}) {
  const author = post?.author;
  const date = formatPostDate(post);
  const readingTime = post?.reading_time || 1;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Avatar className="size-10">
        {author?.avatar && <AvatarImage src={author.avatar} alt="" />}
        <AvatarFallback>{getInitials(author?.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 text-sm leading-5">
        {author?.username ? (
          // z-10 keeps the author link clickable above a card's stretched link.
          <Link
            href={`/author/${author.username}`}
            className="relative z-10 block truncate font-semibold text-foreground hover:underline"
          >
            {author.name}
          </Link>
        ) : (
          <span className="block truncate font-semibold text-foreground">
            {author?.name}
          </span>
        )}
        <p className="text-muted-foreground">
          {date && <time dateTime={getPostIsoDate(post)}>{date}</time>}
          {date && <span aria-hidden> • </span>}
          {readingTime} min read
        </p>
      </div>
    </div>
  );
}
