import "server-only";
import { encode } from "html-entities";
import { marked } from "marked";

export type ContentFormat = "markdown" | "html";

/**
 * A post body from an AI app in the editor's stored format (entity-encoded
 * HTML). Markdown is converted first; the result is sanitized when saved,
 * like anything written in the editor.
 */
export function toStoredContent(content: string, format: ContentFormat) {
  const html = format === "markdown" ? (marked.parse(content, { async: false, gfm: true, breaks: false }) as string) : content;
  return encode(html);
}
