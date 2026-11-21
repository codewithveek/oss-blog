"use client";
import { useId } from "react";
import { format } from "date-fns";
import { SearchIcon, SendIcon } from "lucide-react";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { StatusBadge } from "@/src/components/dashboard/status-badge";
import { Pagination } from "@/src/components/pagination";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useCan } from "@/src/hooks/use-can";
import { SUBSCRIBER_FILTERS, useNewsletterAdmin } from "@/src/hooks/use-newsletter-admin";

const filterLabels = { subscribed: "Subscribed", unsubscribed: "Unsubscribed" };

export const DashboardNewsletterPage = () => {
  const admin = useNewsletterAdmin();
  const { can } = useCan();
  const formId = useId();

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Newsletter"
        description="People who signed up for new articles by email. Only confirmed addresses receive emails."
        actions={
          can("newsletters:write") && (
            <Button onClick={admin.openSend}>
              <SendIcon />
              Send an article
            </Button>
          )
        }
      />

      <Tabs value={admin.status} onValueChange={(value) => admin.setStatus(value as (typeof SUBSCRIBER_FILTERS)[number])}>
        <TabsList variant="line" className="w-full justify-start gap-2 border-b">
          {SUBSCRIBER_FILTERS.map((filter) => (
            <TabsTrigger key={filter} value={filter} className="flex-none px-3">
              {filterLabels[filter]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="rounded-xl border bg-background shadow-xs">
        <div className="flex items-center gap-3 border-b p-4">
          <div className="relative w-full sm:w-80">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              type="search"
              aria-label="Search subscribers"
              placeholder="Search email or name"
              value={admin.search}
              onChange={(event) => admin.setSearch(event.target.value)}
              className="pl-10"
            />
          </div>
          <p className="ml-auto hidden text-sm text-muted-foreground sm:block">
            {admin.total.toLocaleString()} {admin.total === 1 ? "person" : "people"}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs font-semibold text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Confirmed</th>
                <th scope="col" className="hidden px-4 py-3 md:table-cell">Signed up from</th>
                <th scope="col" className="hidden px-4 py-3 sm:table-cell">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {admin.isLoading
                ? [0, 1, 2, 3].map((row) => (
                    <tr key={row}>
                      <td colSpan={4} className="px-4 py-4"><Skeleton className="h-5 w-full" /></td>
                    </tr>
                  ))
                : admin.subscribers.map((subscriber) => (
                    <tr key={subscriber.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{subscriber.email}</p>
                        {subscriber.name && <p className="text-xs text-muted-foreground">{subscriber.name}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={subscriber.verification_status === "verified" ? "success" : "warning"}>
                          {subscriber.verification_status === "verified" ? "confirmed" : "not confirmed"}
                        </StatusBadge>
                      </td>
                      <td className="hidden max-w-xs truncate px-4 py-3 text-muted-foreground md:table-cell">
                        {subscriber.referrer ? safePath(subscriber.referrer) : "—"}
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground sm:table-cell">
                        {format(new Date(subscriber.created_at), "d MMM yyyy")}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!admin.isLoading && !admin.subscribers.length && (
            <p className="px-4 py-16 text-center text-muted-foreground">
              {admin.isError ? "Subscribers couldn't be loaded." : admin.search ? "No one matches that search." : "No subscribers yet."}
            </p>
          )}
        </div>
        <Pagination
          currentPage={admin.page}
          totalPages={admin.totalPages}
          onPageChange={admin.setPage}
          isLoading={admin.isFetching}
          className="mx-4 mb-4 pt-4"
        />
      </div>

      <Dialog open={admin.sending} onOpenChange={(open) => !open && admin.closeSend()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send an article</DialogTitle>
            <DialogDescription>
              Emails the article to every confirmed subscriber, with an unsubscribe link. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <form
            id={formId}
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              admin.sendPost(String(data.get("postId")), String(data.get("subject") ?? "").trim());
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-post`}>Article</Label>
              <select
                id={`${formId}-post`}
                name="postId"
                required
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {admin.recentPosts.map((post) => (
                  <option key={post!.post_id} value={post!.post_id}>
                    {post!.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-subject`}>Subject</Label>
              <Input id={`${formId}-subject`} name="subject" placeholder="Defaults to the article title" />
            </div>
            {admin.sendError && <p role="alert" className="text-sm text-destructive">{admin.sendError}</p>}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={admin.closeSend} disabled={admin.isSending}>
              Cancel
            </Button>
            <Button type="submit" form={formId} disabled={admin.isSending || !admin.recentPosts.length}>
              {admin.isSending ? "Sending…" : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/** Referrer as a short path, without query strings (they can hold personal data). */
function safePath(referrer: string) {
  try {
    const url = new URL(referrer);
    return `${url.hostname}${url.pathname}`;
  } catch {
    return referrer;
  }
}

export default DashboardNewsletterPage;
