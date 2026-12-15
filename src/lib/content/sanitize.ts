import "server-only";
import sanitizeHtml from "sanitize-html";
import { decode, encode } from "html-entities";

/**
 * Allowlist for post bodies: everything the editor can produce, nothing that
 * runs script. Custom blocks keep the lowercase attributes their renderers
 * read (postids, videoid, tweetid, ...).
 */
const POST_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "b", "em", "i", "u", "s", "del", "mark", "sub", "sup", "code",
    "pre", "blockquote", "ul", "ol", "li", "a", "img", "figure", "figcaption",
    "video", "source", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    "colgroup", "col", "div", "span",
  ],
  allowedAttributes: {
    "*": ["id", "class", "style", "data-type", "data-variant", "data-color"],
    a: ["href", "target", "rel", "title"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    video: ["src", "controls", "poster", "width", "height", "preload", "playsinline"],
    figure: ["data-size", "url", "type", "alt", "caption", "width", "height"],
    source: ["src", "type"],
    pre: ["language"],
    blockquote: ["variant"],
    th: ["colspan", "rowspan", "colwidth"],
    td: ["colspan", "rowspan", "colwidth"],
    col: ["span", "style"],
    div: [
      "postids", "customtitle", "videoid", "title", "tweetid", "caption",
      "username", "url", "type", "alt", "position", "size", "width", "height",
    ],
  },
  allowedStyles: {
    "*": { "text-align": [/^(left|right|center|justify)$/] },
    col: { "min-width": [/^\d+px$/], width: [/^\d+px$/] },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowProtocolRelative: false,
  transformTags: {
    // Links opening a new tab must not get a handle on this window.
    a: (tagName, attribs) =>
      attribs.target === "_blank"
        ? { tagName, attribs: { ...attribs, rel: "noopener noreferrer" } }
        : { tagName, attribs },
  },
};

/** Removes anything from post HTML that isn't plain, safe content markup. */
export function sanitizePostHtml(html: string) {
  return sanitizeHtml(html, POST_HTML_OPTIONS);
}

/**
 * Post bodies are stored entity-encoded by the editor. Decodes, then
 * sanitizes, giving HTML that is safe to render.
 */
export function decodePostHtml(stored: string | null | undefined) {
  return sanitizePostHtml(decode(stored || ""));
}

/**
 * Cleans an incoming post body before it is saved, keeping the encoded
 * storage format the editor reads back.
 */
export function sanitizeStoredPostHtml(stored: string) {
  return encode(decodePostHtml(stored));
}

/**
 * Plain (not entity-encoded) HTML from outside the editor, e.g. an AI app,
 * in the stored format. Not decoded first, so "&lt;script&gt;" written as
 * text stays text.
 */
export function storeRawPostHtml(html: string) {
  return encode(sanitizePostHtml(html));
}
