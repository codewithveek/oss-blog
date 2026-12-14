"use client";
import { useId, useState } from "react";
import { format } from "date-fns";
import { CheckIcon, CopyIcon, ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/src/components/dashboard/confirm-dialog";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/src/components/ui/sheet";
import { Textarea } from "@/src/components/ui/textarea";
import { useCan } from "@/src/hooks/use-can";
import { useCopyToClipboard } from "@/src/hooks/use-copy-to-clipboard";
import type { MediaLibraryState } from "@/src/hooks/use-media-library";
import type { MediaResponse } from "@/src/types";
import { formatBytes } from "@/src/utils";

/** Side panel with a large preview, file facts, and editable name, alt text and caption. */
export function MediaDetails({ library }: { library: MediaLibraryState }) {
  const media = library.details;
  return (
    <Sheet open={media !== null} onOpenChange={(open) => !open && library.closeDetails()}>
      <SheetContent className="w-full gap-0 overflow-y-auto data-[side=right]:sm:max-w-md">
        {/* Keyed so the form resets when another file is opened. */}
        {media && <DetailsBody key={media.id} media={media} library={library} />}
      </SheetContent>
    </Sheet>
  );
}

function DetailsBody({ media, library }: { media: MediaResponse; library: MediaLibraryState }) {
  const { can } = useCan();
  const formId = useId();
  const [confirming, setConfirming] = useState(false);
  const { copied, copy } = useCopyToClipboard();
  const canEdit = can("media:edit");
  const usage = library.usage;
  const articles = (count: number) => (count === 1 ? "1 article" : `${count} articles`);
  const usedLabel = !usage
    ? "…"
    : [usage.coverUses && `cover of ${articles(usage.coverUses)}`, usage.contentUses && `in ${articles(usage.contentUses)}`]
        .filter(Boolean)
        .join(", ")
        .replace(/^./, (c) => c.toUpperCase()) || "Not used";

  return (
    <>
      <SheetHeader className="border-b pr-12">
        <SheetTitle className="truncate">{media.name}</SheetTitle>
        <SheetDescription>
          {[media.mime_type || media.type, media.size > 0 && formatBytes(media.size)].filter(Boolean).join(" · ")}
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-6 p-4">
        <Preview media={media} />

        <div className="flex items-center gap-2">
          <p title={media.url} className="min-w-0 flex-1 truncate rounded-lg border bg-surface px-3 py-2 font-mono text-xs text-muted-foreground">
            {media.url}
          </p>
          <Button variant="outline" size="icon" aria-label={copied ? "Copied" : "Copy address"} onClick={() => copy(media.url)}>
            {copied ? <CheckIcon /> : <CopyIcon />}
          </Button>
          <a
            href={media.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Open in a new tab"
            className={buttonVariants({ variant: "outline", size: "icon" })}
          >
            <ExternalLinkIcon />
          </a>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <Fact label="Dimensions" value={media.width && media.height ? `${media.width} × ${media.height}` : "—"} />
          <Fact label="Folder" value={media.folder || "—"} />
          <Fact label="Uploaded" value={media.created_at ? format(new Date(media.created_at), "d MMM yyyy") : "—"} />
          <Fact label="Used" value={usedLabel} />
        </dl>

        <form
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            library.saveDetails({
              name: String(data.get("name") ?? ""),
              alt_text: String(data.get("alt_text") ?? ""),
              caption: String(data.get("caption") ?? ""),
            });
          }}
        >
          <fieldset disabled={!canEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>Name</Label>
              <Input id={`${formId}-name`} name="name" defaultValue={media.name} required maxLength={255} />
            </div>
            {media.type === "image" && (
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-alt`}>Alt text</Label>
                <Textarea
                  id={`${formId}-alt`}
                  name="alt_text"
                  rows={2}
                  maxLength={255}
                  defaultValue={media.alt_text ?? ""}
                  placeholder="What the image shows, for people using screen readers"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-caption`}>Caption</Label>
              <Input id={`${formId}-caption`} name="caption" maxLength={255} defaultValue={media.caption ?? ""} />
            </div>
          </fieldset>
        </form>
      </div>

      <SheetFooter className="mt-auto flex-row border-t">
        {can("media:delete") && (
          <Button
            variant="ghost"
            className="mr-auto text-destructive hover:text-destructive"
            onClick={() => setConfirming(true)}
            disabled={!usage}
          >
            <Trash2Icon />
            Remove
          </Button>
        )}
        {canEdit && (
          <Button type="submit" form={formId} disabled={library.isSaving}>
            {library.isSaving ? "Saving…" : "Save changes"}
          </Button>
        )}
      </SheetFooter>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Remove this file from the library?"
        description={
          <>
            {usage?.coverUses
              ? `${usage.coverUses === 1 ? "1 article uses" : `${usage.coverUses} articles use`} it as a cover and will show no cover. `
              : ""}
            {usage?.contentUses
              ? `${articles(usage.contentUses)} ${usage.contentUses === 1 ? "shows" : "show"} it in the text, so the file stays online for ${usage.contentUses === 1 ? "it" : "them"}.`
              : usage?.inStorage
                ? "Nothing else uses it, so the file is also deleted from storage."
                : "The file is hosted elsewhere and stays where it is."}
          </>
        }
        confirmLabel="Remove"
        pendingLabel="Removing…"
        isPending={library.isRemoving}
        onConfirm={library.removeDetails}
      />
    </>
  );
}

function Preview({ media }: { media: MediaResponse }) {
  const frame = "overflow-hidden rounded-xl border bg-surface";
  switch (media.type) {
    case "image":
      return (
        <div className={`${frame} flex h-64 justify-center`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- library files come from any host */}
          <img src={media.url} alt={media.alt_text || ""} className="h-full w-full object-contain" />
        </div>
      );
    case "video":
      return <video src={media.url} controls preload="metadata" className={`${frame} max-h-80 w-full`} />;
    case "audio":
      return <audio src={media.url} controls preload="metadata" className="w-full" />;
    case "pdf":
      return <object data={media.url} type="application/pdf" title={media.name} className={`${frame} h-80 w-full`} />;
    default:
      return null;
  }
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate font-medium text-foreground">{value}</dd>
    </div>
  );
}
