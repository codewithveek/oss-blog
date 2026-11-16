"use client";
import { FaXTwitter } from "react-icons/fa6";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useTweetEmbed } from "@/src/hooks/use-tweet-embed";

/** Embedded X post, with a plain link when the embed can't load. */
export function TweetEmbed({
  tweetId,
  username,
  caption,
}: {
  tweetId: string;
  username?: string;
  caption?: string;
}) {
  const { ref, status } = useTweetEmbed(tweetId);
  const href = `https://x.com/${username || "i"}/status/${encodeURIComponent(tweetId)}`;

  return (
    <figure className="my-8">
      {status === "loading" && (
        <div aria-hidden className="mx-auto max-w-[550px] rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-4/5" />
          <Skeleton className="mt-4 h-40 w-full" />
        </div>
      )}
      <div ref={ref} className={status === "ready" ? undefined : "hidden"} />
      {status === "failed" && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto flex max-w-[550px] items-center gap-3 rounded-xl border p-4 text-foreground no-underline hover:bg-surface"
        >
          <FaXTwitter className="size-5 shrink-0" />
          <span>
            View this post on X{username ? ` by @${username}` : ""}
          </span>
        </a>
      )}
      {caption && (
        <figcaption className="mt-3 text-center text-sm text-subtle-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
