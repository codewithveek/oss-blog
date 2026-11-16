export type ShareNetwork = "x" | "facebook" | "linkedin";

/** Share-intent URL for a social network. */
export function getShareUrl(network: ShareNetwork, url: string, title = "") {
  const encodedUrl = encodeURIComponent(url);
  switch (network) {
    case "x":
      return `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(title)}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
  }
}
