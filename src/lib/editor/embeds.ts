/** Finds a YouTube video id in a link (watch, youtu.be, shorts, embed) or a bare id. */
export function parseYouTubeId(input: string) {
  const value = input.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id =
      url.searchParams.get("v") ||
      url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/)?.[1] ||
      null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Finds the post id and author in a link to a post on X or Twitter. */
export function parseTweetUrl(input: string) {
  const match = input
    .trim()
    .match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:twitter|x)\.com\/(\w{1,15})\/status(?:es)?\/(\d{1,20})/i);
  return match ? { username: match[1], tweetId: match[2] } : null;
}
