import { cn } from "@/src/lib/utils";

export const MEDIA_SIZES = ["small", "medium", "large"] as const;
export type MediaSize = (typeof MEDIA_SIZES)[number];

/** Older posts stored "full"; it shows like "large". */
export function toMediaSize(value: unknown): MediaSize {
  return MEDIA_SIZES.includes(value as MediaSize) ? (value as MediaSize) : "large";
}

const sizeClasses: Record<MediaSize, string> = {
  small: "mx-auto max-w-sm",
  medium: "mx-auto max-w-xl",
  large: "",
};

export type MediaFigureProps = {
  url: string;
  type?: string | null;
  alt?: string | null;
  caption?: React.ReactNode;
  size?: unknown;
  width?: number | string | null;
  height?: number | string | null;
  className?: string;
};

/**
 * An image or video block in a post, with an optional caption. Used by
 * the article page and by the editor, so both look the same.
 */
export function MediaFigure({ url, type, alt, caption, size, width, height, className }: MediaFigureProps) {
  // Attributes come from stored HTML; only web addresses become a src.
  if (!/^(https?:\/\/|\/(?!\/))/i.test(url)) return null;
  const dimensions = {
    width: Number(width) > 0 ? Number(width) : undefined,
    height: Number(height) > 0 ? Number(height) : undefined,
  };
  return (
    <figure className={cn("w-full", sizeClasses[toMediaSize(size)], className)}>
      {type === "video" ? (
        <video src={url} controls preload="metadata" playsInline className="w-full" {...dimensions} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- post media can come from any host
        <img src={url} alt={alt || ""} loading="lazy" className="mx-auto" {...dimensions} />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
