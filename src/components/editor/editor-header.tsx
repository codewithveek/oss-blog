"use client";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowLeftIcon, CircleAlertIcon, ExternalLinkIcon, PanelRightIcon } from "lucide-react";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Spinner } from "@/src/components/ui/spinner";
import { usePostSaveStatus, type usePostPublishing } from "@/src/hooks/use-post-editor";
import { usePostUrl } from "@/src/hooks/use-post-settings";
import { cn } from "@/src/lib/utils";

type Publishing = ReturnType<typeof usePostPublishing>;

/** Top bar: back to posts, save state, preview, settings and publish. */
export function EditorHeader({
  publishing,
  settingsOpen,
  onToggleSettings,
}: {
  publishing: Publishing;
  settingsOpen: boolean;
  onToggleSettings: () => void;
}) {
  const url = usePostUrl();
  const busy = publishing.pending !== null;

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 sm:px-4">
      <Link
        href="/dashboard/posts"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-1 px-2 text-muted-foreground")}
      >
        <ArrowLeftIcon />
        <span className="hidden sm:inline">Posts</span>
      </Link>
      <SaveStatus onRetry={publishing.saveNow} />

      <div className="ml-auto flex items-center gap-1.5">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}
          >
            {publishing.isPublished ? "View" : "Preview"}
            <ExternalLinkIcon />
          </a>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggleSettings}
          aria-label={settingsOpen ? "Hide post settings" : "Show post settings"}
          aria-pressed={settingsOpen}
          className={cn(settingsOpen && "bg-muted text-foreground")}
        >
          <PanelRightIcon />
        </Button>

        {publishing.isPublished ? (
          <>
            {publishing.canPublish && (
              <Button variant="outline" size="sm" disabled={busy} onClick={() => publishing.unpublish()}>
                {publishing.pending === "unpublish" ? "Unpublishing…" : "Unpublish"}
              </Button>
            )}
            <Button size="sm" disabled={busy} onClick={() => publishing.saveNow()}>
              {publishing.pending === "save" ? "Updating…" : "Update"}
            </Button>
          </>
        ) : publishing.canPublish ? (
          <Button size="sm" disabled={busy} onClick={() => publishing.publish()}>
            {publishing.pending === "publish" ? <Spinner /> : null}
            {publishing.scheduledAt ? "Publish now" : "Publish"}
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => publishing.saveNow()}>
            {publishing.pending === "save" ? "Saving…" : "Save draft"}
          </Button>
        )}
      </div>
    </header>
  );
}

function SaveStatus({ onRetry }: { onRetry: () => void }) {
  const status = usePostSaveStatus();

  let content: React.ReactNode;
  if (status.isSaving) {
    content = (
      <>
        <Spinner className="size-3.5" /> Saving…
      </>
    );
  } else if (status.hasError) {
    content = (
      <span className="flex min-w-0 items-center gap-1.5 text-destructive">
        <CircleAlertIcon className="size-3.5 shrink-0" />
        <span className="truncate" title={status.error ?? undefined}>
          {status.error ?? "Not saved"}
        </span>
        <button type="button" onClick={onRetry} className="shrink-0 font-medium underline underline-offset-2">
          Retry
        </button>
      </span>
    );
  } else if (status.isDirty) {
    content = "Unsaved changes";
  } else if (status.lastUpdate) {
    content = `Saved ${format(status.lastUpdate, "HH:mm")}`;
  }

  return (
    <p role="status" className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      {content}
    </p>
  );
}
