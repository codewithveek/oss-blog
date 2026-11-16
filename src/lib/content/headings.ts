import type { LinkedPost } from "@/src/lib/queries/linked-posts";
import { generateSlug, stripHtml } from "@/src/utils";

/** Post HTML that is safe to render, plus its headings for navigation. */
export interface PreparedContent {
  html: string;
  headings: ContentHeading[];
  /** Posts referenced by post cards, keyed by post_id. */
  linkedPosts?: Record<string, LinkedPost>;
}

export interface ContentHeading {
  id: string;
  text: string;
  level: number;
}

const HEADING_PATTERN = /<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/gi;
const ID_PATTERN = /\sid=(?:"([^"]*)"|'([^']*)')/i;

/**
 * Guarantees every heading in post HTML has a unique id and returns the
 * headings for a table of contents. Existing ids written by the editor are
 * kept; missing ones are derived from the heading text.
 */
export function prepareHeadings(html: string): PreparedContent {
  const headings: ContentHeading[] = [];
  const used = new Map<string, number>();

  const output = html.replace(
    HEADING_PATTERN,
    (match, level: string, attrs: string, inner: string) => {
      const text = stripHtml(inner).trim();
      if (!text) return match;

      const existing = attrs.match(ID_PATTERN);
      const base =
        existing?.[1] || existing?.[2] || generateSlug(text) || "section";
      const seen = used.get(base) ?? 0;
      used.set(base, seen + 1);
      const id = seen === 0 ? base : `${base}-${seen + 1}`;

      headings.push({ id, text, level: Number(level) });

      const cleanAttrs = attrs.replace(ID_PATTERN, "");
      return `<h${level}${cleanAttrs} id="${id}">${inner}</h${level}>`;
    }
  );

  return { html: output, headings };
}
