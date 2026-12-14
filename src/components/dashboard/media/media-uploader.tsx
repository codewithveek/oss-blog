"use client";
import { useId } from "react";
import { AlertCircleIcon, CheckCircle2Icon, LinkIcon, RotateCwIcon, UploadCloudIcon, XIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Spinner } from "@/src/components/ui/spinner";
import { MAX_UPLOAD_BYTES, useMediaUpload, useMediaUrlImport, type QueuedFile } from "@/src/hooks/use-media-upload";
import { cn } from "@/src/lib/utils";
import type { MediaResponse, MediaType } from "@/src/types";
import { formatBytes } from "@/src/utils";
import { MediaTypeIcon } from "./media-tile";

type Props = { onUploaded?: (media: MediaResponse[]) => void };

/** Drop zone; files upload as soon as they're added, each with its own progress. */
export function MediaUploader({ onUploaded }: Props) {
  const upload = useMediaUpload({ onUploaded });
  const hasFinished = upload.queue.some((item) => item.status === "done" || item.status === "failed");

  return (
    <div className="space-y-4">
      <div
        {...upload.getRootProps({
          className: cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-background px-6 py-12 text-center transition outline-none",
            "hover:border-primary/60 hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50",
            upload.isDragActive && "border-primary bg-primary/5"
          ),
        })}
      >
        <input {...upload.getInputProps()} />
        <span className="flex size-11 items-center justify-center rounded-xl border bg-background shadow-xs">
          <UploadCloudIcon aria-hidden className="size-5 text-muted-foreground" />
        </span>
        <div>
          <p className="text-sm">
            <span className="font-semibold text-primary">Click to upload</span>{" "}
            <span className="text-muted-foreground">or drag and drop</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Images, video, audio, PDF or Word, up to {formatBytes(MAX_UPLOAD_BYTES)} each
          </p>
        </div>
      </div>

      {upload.queue.length > 0 && (
        <div className="space-y-3">
          <ul className="space-y-2" aria-live="polite">
            {upload.queue.map((item) => (
              <QueueItem
                key={item.id}
                item={item}
                onRetry={() => upload.retry(item)}
                onRemove={() => upload.remove(item.id)}
              />
            ))}
          </ul>
          {hasFinished && !upload.isUploading && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={upload.clear}>
                Clear list
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const statusText: Record<QueuedFile["status"], string> = {
  waiting: "Waiting",
  uploading: "Uploading",
  saving: "Adding to library",
  done: "Uploaded",
  failed: "Failed",
};

function QueueItem({ item, onRetry, onRemove }: { item: QueuedFile; onRetry: () => void; onRemove: () => void }) {
  const kind = item.file.type.split("/")[0];
  const type: MediaType = item.file.type === "application/pdf" ? "pdf" : kind === "image" || kind === "video" || kind === "audio" ? kind : "doc";
  const busy = item.status === "uploading" || item.status === "saving";
  return (
    <li className="flex items-center gap-3 rounded-xl border bg-background p-3">
      <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-surface">
        {item.preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URL
          <img src={item.preview} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-subtle-foreground">
            <MediaTypeIcon type={type} className="size-5" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm font-medium text-foreground">{item.file.name}</p>
          <p className="shrink-0 text-xs text-muted-foreground">{formatBytes(item.file.size)}</p>
        </div>
        {item.status === "failed" ? (
          <p role="alert" className="mt-1 text-xs text-destructive">{item.error}</p>
        ) : (
          <div className="mt-2 flex items-center gap-3">
            <div
              role="progressbar"
              aria-label={`${item.file.name}: ${statusText[item.status]}`}
              aria-valuenow={item.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${item.progress}%` }} />
            </div>
            <span className="w-28 shrink-0 text-right text-xs text-muted-foreground">
              {item.status === "uploading" ? `${item.progress}%` : statusText[item.status]}
            </span>
          </div>
        )}
      </div>
      {item.status === "done" && <CheckCircle2Icon aria-label="Uploaded" className="size-5 shrink-0 text-success" />}
      {item.status === "failed" && (
        <>
          <AlertCircleIcon aria-hidden className="size-5 shrink-0 text-destructive" />
          <Button variant="ghost" size="icon-sm" aria-label={`Retry ${item.file.name}`} onClick={onRetry}>
            <RotateCwIcon />
          </Button>
        </>
      )}
      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${item.file.name}`} onClick={onRemove} disabled={busy}>
        <XIcon />
      </Button>
    </li>
  );
}

/** Copies a file from a public web address into the library. */
export function MediaUrlImport({ onUploaded }: Props) {
  const { importUrl, isImporting, error } = useMediaUrlImport({ onUploaded });
  const formId = useId();
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const ok = await importUrl({
          url: String(data.get("url") ?? "").trim(),
          filename: String(data.get("filename") ?? "").trim() || undefined,
        });
        if (ok) form.reset();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${formId}-url`}>File address</Label>
        <div className="relative">
          <LinkIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
          <Input id={`${formId}-url`} name="url" type="url" required placeholder="https://example.com/photo.jpg" className="pl-10" disabled={isImporting} />
        </div>
        <p className="text-xs text-muted-foreground">The file is copied, so it keeps working if the original goes away.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${formId}-name`}>
          Name <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input id={`${formId}-name`} name="filename" maxLength={120} placeholder="Taken from the file if empty" disabled={isImporting} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" disabled={isImporting}>
          {isImporting ? (
            <>
              <Spinner /> Copying…
            </>
          ) : (
            "Add to library"
          )}
        </Button>
      </div>
    </form>
  );
}
