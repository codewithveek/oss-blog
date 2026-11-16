/**
 * YouTube video. Uses the privacy-enhanced domain (no cookies until the
 * reader presses play) and loads lazily.
 */
export function YouTubeEmbed({ videoId, title }: { videoId: string; title?: string }) {
  return (
    <figure className="my-8">
      <div className="aspect-video overflow-hidden rounded-lg bg-muted">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`}
          title={title || "YouTube video"}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="size-full border-0"
        />
      </div>
      {title && (
        <figcaption className="mt-3 text-center text-sm text-subtle-foreground">
          {title}
        </figcaption>
      )}
    </figure>
  );
}
