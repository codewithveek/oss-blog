import "server-only";
import { decode, encode } from "html-entities";
import { toHtml } from "hast-util-to-html";
import { common, createLowlight } from "lowlight";

const lowlight = createLowlight(common);

const CODE_BLOCK = /<pre([^>]*)>\s*<code([^>]*)>([\s\S]*?)<\/code>\s*<\/pre>/gi;
const LANGUAGE_ATTR = /\slanguage="([^"]*)"/i;
const CLASS_LANGUAGE = /language-([\w+#-]+)/i;

/**
 * Syntax-highlights code blocks in post HTML on the server, so readers don't
 * download a highlighter. Each block becomes
 * <pre data-language="ts"><code class="hljs language-ts">…spans…</code></pre>.
 * Unknown languages are auto-detected; failures leave the code plain.
 */
export function highlightCodeBlocks(html: string) {
  return html.replace(CODE_BLOCK, (match, preAttrs: string, codeAttrs: string, inner: string) => {
    // Code blocks hold escaped text; drop any stray tags, then unescape.
    const text = decode(inner.replace(/<[^>]*>/g, ""));
    const requested =
      preAttrs.match(LANGUAGE_ATTR)?.[1] || codeAttrs.match(CLASS_LANGUAGE)?.[1] || "";
    const language = requested && lowlight.registered(requested) ? requested : "";

    try {
      const tree = language
        ? lowlight.highlight(language, text)
        : lowlight.highlightAuto(text);
      const detected = language || (tree.data as { language?: string } | undefined)?.language || "";
      const label = encode(requested || detected);
      return `<pre data-language="${label}"><code class="hljs${detected ? ` language-${encode(detected)}` : ""}">${toHtml(tree)}</code></pre>`;
    } catch {
      return match;
    }
  });
}
