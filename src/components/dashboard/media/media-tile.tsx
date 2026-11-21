"use client";
import { CheckIcon, FileIcon, FileTextIcon, FilmIcon, ImageIcon, MusicIcon } from "lucide-react";
import type { MediaResponse, MediaType } from "@/src/types";
import { cn } from "@/src/lib/utils";
import { formatBytes } from "@/src/utils";

const typeIcons: Record<MediaType, typeof FileIcon> = {
  image: ImageIcon,
  video: FilmIcon,
  audio: MusicIcon,
  pdf: FileTextIcon,
  doc: FileTextIcon,
};

/** "1.2 MB · 1600×1067", leaving out what isn't known (files added by link may have no size). */
export function mediaFacts(media: Pick<MediaResponse, "size" | "width" | "height">) {
  return [media.size > 0 && formatBytes(media.size), media.width && media.height && `${media.width}×${media.height}`]
    .filter(Boolean)
    .join(" · ");
}

export function MediaTypeIcon({ type, className }: { type: MediaType; className?: string }) {
  const Icon = typeIcons[type] ?? FileIcon;
  return <Icon aria-hidden className={className} />;
}

/** Thumbnail for any file type: the image, a video frame, or a type icon. */
export function MediaThumbnail({ media, className }: { media: MediaResponse; className?: string }) {
  if (media.type === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- library files come from any host
      <img src={media.url} alt={media.alt_text || ""} loading="lazy" className={cn("size-full object-cover", className)} />
    );
  }
  if (media.type === "video") {
    return <video src={`${media.url}#t=0.1`} muted preload="metadata" className={cn("size-full object-cover", className)} />;
  }
  return (
    <div className={cn("flex size-full items-center justify-center bg-surface text-subtle-foreground", className)}>
      <MediaTypeIcon type={media.type} className="size-8" />
    </div>
  );
}

/**
 * One file in the grid. In picker mode clicking selects it; otherwise it
 * opens the details panel.
 */
export function MediaTile({
  media,
  selected,
  selectable,
  onClick,
}: {
  media: MediaResponse;
  selected?: boolean;
  selectable?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selectable ? selected : undefined}
      className={cn(
        "group relative flex w-full flex-col overflow-hidden rounded-xl border bg-background text-left shadow-xs outline-none transition",
        "hover:border-foreground/20 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50",
        selected && "border-primary ring-2 ring-primary"
      )}
    >
      <div className="relative aspect-4/3 w-full overflow-hidden bg-surface">
        <MediaThumbnail media={media} className="transition duration-300 group-hover:scale-[1.02]" />
        {selectable && (
          <span
            aria-hidden
            className={cn(
              "absolute top-2.5 right-2.5 flex size-6 items-center justify-center rounded-md border-2 border-white/90 bg-black/20 text-primary-foreground shadow-sm backdrop-blur-sm transition",
              selected ? "border-primary bg-primary" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
            )}
          >
            {selected && <CheckIcon className="size-4" strokeWidth={3} />}
          </span>
        )}
        {media.type !== "image" && (
          <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">
            {media.type}
          </span>
        )}
      </div>
      <div className="min-w-0 px-3 py-2.5">
        <p className="truncate text-sm font-medium text-foreground">{media.name}</p>
        <p className="text-xs text-muted-foreground">{mediaFacts(media) || media.type}</p>
      </div>
    </button>
  );
}
