"use client";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useCopyToClipboard } from "@/src/hooks/use-copy-to-clipboard";

/**
 * Code block in an article. The highlighted markup arrives as children
 * (highlighted on the server); `code` is the plain text for copying.
 */
export function CodeBlock({
  language,
  code,
  children,
}: {
  language?: string;
  code: string;
  children: React.ReactNode;
}) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <figure className="code-block">
      <figcaption className="flex items-center justify-between border-b border-(--code-border) px-4 py-2 text-xs text-(--code-muted)">
        <span className="font-mono">{language || "code"}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 outline-none transition-colors hover:bg-white/10 hover:text-(--code-foreground) focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </figcaption>
      <pre>{children}</pre>
    </figure>
  );
}
