"use client";
import { EyeIcon } from "lucide-react";
import { DashboardPanel } from "@/src/components/dashboard/page-header";
import { Skeleton } from "@/src/components/ui/skeleton";
import { usePopularPosts } from "@/src/hooks/use-dashboard-overview";
import { generatePostUrl } from "@/src/utils";

/** Top five posts by views. Needs built-in view counts to be on. */
export function PopularPosts({ enabled }: { enabled: boolean }) {
  const { posts, isLoading } = usePopularPosts();

  return (
    <DashboardPanel title="Most read" bodyClassName="p-0">
      {!enabled ? (
        <p className="px-5 py-12 text-center text-sm text-muted-foreground">
          Turn on built-in view counts to rank articles.
        </p>
      ) : isLoading ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-10 w-full" />
          ))}
        </div>
      ) : !posts.length ? (
        <p className="px-5 py-12 text-center text-sm text-muted-foreground">No published posts yet.</p>
      ) : (
        <ol className="divide-y">
          {posts.map((post, index) => (
            <li key={post?.id} className="flex items-center gap-4 px-5 py-3">
              <span className="w-5 text-sm font-semibold text-subtle-foreground tabular-nums">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <a
                  href={generatePostUrl(post)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-sm font-semibold text-foreground hover:underline"
                >
                  {post?.title}
                </a>
                <p className="truncate text-xs text-muted-foreground">{post?.author?.name}</p>
              </div>
              <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
                <EyeIcon aria-hidden className="size-4" />
                {(post?.views?.count ?? 0).toLocaleString()}
                <span className="sr-only">views</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </DashboardPanel>
  );
}
