"use client";
import Link from "next/link";
import { decode } from "html-entities";
import { CheckIcon, EyeOffIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/src/components/dashboard/confirm-dialog";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { StatusBadge } from "@/src/components/dashboard/status-badge";
import { Pagination } from "@/src/components/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useCan } from "@/src/hooks/use-can";
import { MODERATION_TABS, useCommentModeration } from "@/src/hooks/use-comment-moderation";
import { getInitials } from "@/src/lib/content/post";
import { formatDate } from "@/src/utils";

const tabLabels = { pending: "Awaiting review", approved: "Approved", disapproved: "Hidden", all: "All" };
const statusTone = { approved: "success", pending: "warning", disapproved: "neutral", deleted: "danger" } as const;

export default function CommentsPage() {
  const mod = useCommentModeration();
  const { can } = useCan();

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Comments"
        description={
          <>
            Approve, hide or delete reader comments.{" "}
            <Link href="/dashboard/settings?tab=general" className="font-semibold text-brand hover:underline">
              Review settings
            </Link>
          </>
        }
      />

      <Tabs value={mod.tab} onValueChange={(value) => mod.setTab(value as (typeof MODERATION_TABS)[number])}>
        <TabsList variant="line" className="w-full justify-start gap-2 overflow-x-auto border-b">
          {MODERATION_TABS.map((tab) => {
            const count = tab === "all" ? undefined : mod.counts[tab];
            return (
              <TabsTrigger key={tab} value={tab} className="flex-none gap-2 px-3">
                {tabLabels[tab]}
                {count ? (
                  <span className="rounded-full bg-muted px-1.5 text-xs font-semibold text-muted-foreground tabular-nums">{count}</span>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <div className="rounded-xl border bg-background shadow-xs">
        <div className="border-b p-4">
          <div className="relative sm:w-80">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              type="search"
              aria-label="Search comments"
              placeholder="Search comment text"
              value={mod.search}
              onChange={(event) => mod.setSearch(event.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {mod.isLoading ? (
          <div className="space-y-4 p-4">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-20 w-full" />
            ))}
          </div>
        ) : !mod.comments.length ? (
          <p className="px-4 py-16 text-center text-muted-foreground">
            {mod.isError
              ? "Comments couldn't be loaded."
              : mod.tab === "pending"
                ? "Nothing waiting for review."
                : "No comments here."}
          </p>
        ) : (
          <ul className="divide-y">
            {mod.comments.map((comment) => (
              <li key={comment.id} className="flex flex-col gap-3 p-4 sm:flex-row">
                <Avatar className="size-9">
                  {comment.author?.avatar && <AvatarImage src={comment.author.avatar} alt="" />}
                  <AvatarFallback>{getInitials(comment.author?.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-semibold text-foreground">{comment.author?.name ?? "Deleted user"}</span>
                    {comment.author?.email && <span className="text-muted-foreground"> · {comment.author.email}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(new Date(comment.created_at))}
                    {comment.post && (
                      <>
                        {" "}on{" "}
                        <Link href={`/dashboard/posts/edit/${comment.post.post_id}`} className="font-semibold text-brand hover:underline">
                          {comment.post.title || "Untitled"}
                        </Link>
                      </>
                    )}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm text-foreground">{decode(comment.content ?? "")}</p>
                </div>
                <div className="flex shrink-0 items-start gap-2 sm:flex-col sm:items-end">
                  <StatusBadge tone={statusTone[comment.status]}>
                    {comment.status === "disapproved" ? "hidden" : comment.status === "pending" ? "awaiting review" : comment.status}
                  </StatusBadge>
                  <div className="flex gap-1">
                    {comment.status !== "approved" && (
                      <Button size="sm" variant="outline" disabled={mod.busyId === comment.id} onClick={() => mod.approve(comment.id)}>
                        <CheckIcon />
                        Approve
                      </Button>
                    )}
                    {comment.status !== "disapproved" && (
                      <Button size="sm" variant="ghost" disabled={mod.busyId === comment.id} onClick={() => mod.hide(comment.id)}>
                        <EyeOffIcon />
                        Hide
                      </Button>
                    )}
                    {can("comments:delete") && (
                      <Button size="icon-sm" variant="ghost" aria-label="Delete comment" onClick={() => mod.askToDelete(comment)}>
                        <Trash2Icon />
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Pagination
          currentPage={mod.page}
          totalPages={mod.totalPages}
          onPageChange={mod.setPage}
          isLoading={mod.isFetching}
          className="mx-4 mb-4 pt-4"
        />
      </div>

      <ConfirmDialog
        open={mod.pendingDelete !== null}
        onOpenChange={(open) => !open && mod.cancelDelete()}
        title="Delete this comment?"
        description="It's removed from the post and from this list. This can't be undone."
        isPending={mod.isDeleting}
        onConfirm={mod.confirmDelete}
      />
    </div>
  );
}
