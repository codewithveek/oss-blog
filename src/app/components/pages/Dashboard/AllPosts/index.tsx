"use client";
import Link from "next/link";
import { format } from "date-fns";
import { ExternalLinkIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, RotateCcwIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/src/components/dashboard/confirm-dialog";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { PostStatusBadge } from "@/src/components/dashboard/status-badge";
import { Pagination } from "@/src/components/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar";
import { buttonVariants } from "@/src/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { Input } from "@/src/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useCan } from "@/src/hooks/use-can";
import { POST_SORTS, POST_STATUS_FILTERS, useDashboardPosts } from "@/src/hooks/use-dashboard-posts";
import { getInitials } from "@/src/lib/content/post";
import { generatePostUrl } from "@/src/utils";

const statusLabels = { all: "All statuses", published: "Published", draft: "Drafts", deleted: "Deleted" };
const sortLabels = { recent: "Recently created", published_at: "Recently published", popular: "Most viewed" };

export default function PostsDashboard() {
  const list = useDashboardPosts();
  const { can, userId } = useCan();

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Posts"
        description={list.isLoading ? undefined : `${list.total.toLocaleString()} ${list.total === 1 ? "post" : "posts"}`}
        actions={
          can("posts:create") && (
            <Link href="/dashboard/posts/new" className={buttonVariants()}>
              <PlusIcon />
              New post
            </Link>
          )
        }
      />

      <div className="rounded-xl border bg-background shadow-xs">
        <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center">
          <div className="relative md:w-80">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              type="search"
              aria-label="Search posts"
              placeholder="Search posts"
              value={list.search}
              onChange={(event) => list.setSearch(event.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-3 md:ml-auto">
            <Select value={list.status} onValueChange={(value) => list.setStatus(value as (typeof POST_STATUS_FILTERS)[number])}>
              <SelectTrigger aria-label="Status" className="min-w-36">
                <SelectValue>{(value: keyof typeof statusLabels) => statusLabels[value]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {POST_STATUS_FILTERS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {statusLabels[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={list.sort} onValueChange={(value) => list.setSort(value as (typeof POST_SORTS)[number])}>
              <SelectTrigger aria-label="Sort" className="min-w-44">
                <SelectValue>{(value: keyof typeof sortLabels) => sortLabels[value]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {POST_SORTS.map((sort) => (
                  <SelectItem key={sort} value={sort}>
                    {sortLabels[sort]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm" aria-busy={list.isFetching}>
            <thead className="bg-surface text-left text-xs font-semibold text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="hidden px-4 py-3 md:table-cell">Author</th>
                <th scope="col" className="hidden px-4 py-3 lg:table-cell">Date</th>
                <th scope="col" className="w-12 px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.isLoading
                ? Array.from({ length: 6 }, (_, index) => (
                    <tr key={index}>
                      <td className="px-4 py-4" colSpan={5}><Skeleton className="h-5 w-full" /></td>
                    </tr>
                  ))
                : list.posts.map((post) => {
                    const isOwner = post.author?.auth_id === userId;
                    const canEdit = isOwner || can("posts:edit");
                    const date = post.published_at || post.created_at;
                    return (
                      <tr key={post.id} className="hover:bg-surface/60">
                        <td className="max-w-md px-4 py-3">
                          {canEdit ? (
                            <Link href={`/dashboard/posts/edit/${post.post_id}`} className="font-semibold text-foreground hover:underline">
                              {post.title || "Untitled"}
                            </Link>
                          ) : (
                            <span className="font-semibold text-foreground">{post.title || "Untitled"}</span>
                          )}
                          {post.category?.name && <p className="mt-0.5 text-xs text-muted-foreground">{post.category.name}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <PostStatusBadge status={post.status} scheduledAt={post.scheduled_at} />
                        </td>
                        <td className="hidden px-4 py-3 md:table-cell">
                          <span className="flex items-center gap-2">
                            <Avatar className="size-7">
                              {post.author?.avatar && <AvatarImage src={post.author.avatar} alt="" />}
                              <AvatarFallback className="text-xs">{getInitials(post.author?.name)}</AvatarFallback>
                            </Avatar>
                            <span className="truncate text-muted-foreground">{post.author?.name}</span>
                          </span>
                        </td>
                        <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground lg:table-cell">
                          {date ? format(new Date(date), "d MMM yyyy") : "—"}
                          <span className="block text-xs text-subtle-foreground">{post.published_at ? "Published" : "Created"}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger aria-label={`Actions for ${post.title || "post"}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
                              <MoreHorizontalIcon />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              {canEdit && (
                                <DropdownMenuItem render={<Link href={`/dashboard/posts/edit/${post.post_id}`} />}>
                                  <PencilIcon />
                                  Edit
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem render={<a href={generatePostUrl(post)} target="_blank" rel="noopener noreferrer" />}>
                                <ExternalLinkIcon />
                                {post.status === "published" ? "View" : "Preview"}
                              </DropdownMenuItem>
                              {canEdit && post.status === "deleted" && (
                                <DropdownMenuItem onClick={() => list.restore(post.post_id)}>
                                  <RotateCcwIcon />
                                  Restore as draft
                                </DropdownMenuItem>
                              )}
                              {can("posts:delete") && post.status !== "deleted" && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem variant="destructive" onClick={() => list.askToDelete(post)}>
                                    <Trash2Icon />
                                    Delete
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
          {!list.isLoading && !list.posts.length && (
            <p className="px-4 py-16 text-center text-muted-foreground">
              {list.isError
                ? "Posts couldn't be loaded. Refresh to try again."
                : list.search || list.status !== "all"
                  ? "No posts match these filters."
                  : "No posts yet. Write your first one."}
            </p>
          )}
        </div>

        <Pagination
          currentPage={list.page}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          isLoading={list.isFetching}
          className="mx-4 mb-4 pt-4"
        />
      </div>

      <ConfirmDialog
        open={list.pendingDelete !== null}
        onOpenChange={(open) => !open && list.cancelDelete()}
        title="Delete this post?"
        description={
          <>
            “{list.pendingDelete?.title || "Untitled"}” will be removed from the site. You can still find it under the
            Deleted filter.
          </>
        }
        isPending={list.isDeleting}
        onConfirm={list.confirmDelete}
      />
    </div>
  );
}
