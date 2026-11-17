export type TutorialVideo = { title: string; videoId: string };

const VIDEO_ID = /^[\w-]{11}$/;

/**
 * YouTube video id from an id or any common YouTube URL
 * (watch?v=, youtu.be/, /embed/, /shorts/, /live/). Null if unrecognised.
 */
export function extractYouTubeId(input: string) {
  const value = input.trim();
  if (VIDEO_ID.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let candidate: string | null | undefined = null;
    if (host === "youtu.be") candidate = url.pathname.slice(1).split("/")[0];
    else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      candidate =
        url.searchParams.get("v") ??
        url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/)?.[1];
    }
    return candidate && VIDEO_ID.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

/** The tutorials list stored in settings (a JSON array), with bad entries dropped. */
export function parseTutorialVideos(value: string | null | undefined): TutorialVideo[] {
  try {
    const parsed = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const videoId = typeof item?.videoId === "string" ? extractYouTubeId(item.videoId) : null;
      const title = typeof item?.title === "string" ? item.title.trim() : "";
      return videoId ? [{ title, videoId }] : [];
    });
  } catch {
    return [];
  }
}

export function serializeTutorialVideos(videos: TutorialVideo[]) {
  return JSON.stringify(videos.map(({ title, videoId }) => ({ title: title.trim(), videoId })));
}
