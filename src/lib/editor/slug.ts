import { generateSlug } from "@/src/utils";

type SlugSource = { status?: string | null; slug?: string | null; title?: string | null };

/**
 * Whether the URL should keep following the title as it's edited: only
 * before the post is published, and only while nobody has set the URL by
 * hand (it's still the placeholder, or still matches the title). A
 * published post's URL never changes on its own, since links to it exist.
 */
export function slugFollowsTitle(post: SlugSource) {
  if (post.status === "published") return false;
  const slug = post.slug || "";
  if (!slug || /^untitled-\d+$/.test(slug)) return true;
  const fromTitle = generateSlug(post.title || "");
  if (!fromTitle) return false;
  // A numbered copy ("my-post-2") was given by the server to avoid a clash.
  return slug === fromTitle || (slug.startsWith(`${fromTitle}-`) && /^\d+$/.test(slug.slice(fromTitle.length + 1)));
}

/** Cleans a URL typed by hand into slug form; empty when nothing usable is left. */
export function cleanSlug(value: string) {
  return generateSlug(value).replace(/-+/g, "-").replace(/^-|-$/g, "");
}

/** `base`, or `base-2`, `base-3`… — the first that isn't in `taken`. */
export function pickAvailableSlug(base: string, taken: Iterable<string>) {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) {
    if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
  }
}
