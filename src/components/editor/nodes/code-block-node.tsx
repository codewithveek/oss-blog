"use client";
import { useMemo } from "react";
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { ChevronDownIcon } from "lucide-react";

/** Labels for the languages people pick most; the rest show their id. */
const LANGUAGE_LABELS: Record<string, string> = {
  bash: "Bash",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  css: "CSS",
  diff: "Diff",
  go: "Go",
  graphql: "GraphQL",
  java: "Java",
  javascript: "JavaScript",
  json: "JSON",
  kotlin: "Kotlin",
  markdown: "Markdown",
  php: "PHP",
  plaintext: "Plain text",
  python: "Python",
  ruby: "Ruby",
  rust: "Rust",
  scss: "SCSS",
  shell: "Shell",
  sql: "SQL",
  swift: "Swift",
  typescript: "TypeScript",
  xml: "HTML / XML",
  yaml: "YAML",
};

/** Code block in the editor, styled like the article's, with a language picker. */
export function CodeBlockNodeView({ node, updateAttributes, extension, editor }: NodeViewProps) {
  const languages = useMemo<string[]>(
    () =>
      [...(extension.options.lowlight?.listLanguages?.() ?? [])].sort((a: string, b: string) =>
        (LANGUAGE_LABELS[a] ?? a).localeCompare(LANGUAGE_LABELS[b] ?? b)
      ),
    [extension.options.lowlight]
  );
  const language: string = node.attrs.language || "";

  return (
    <NodeViewWrapper className="code-block" spellCheck={false}>
      <div
        contentEditable={false}
        className="flex items-center justify-between border-b border-(--code-border) px-4 py-1.5 text-xs text-(--code-muted)"
      >
        <label className="relative inline-flex items-center">
          <span className="sr-only">Language</span>
          <select
            value={language}
            disabled={!editor.isEditable}
            onChange={(event) => updateAttributes({ language: event.target.value || null })}
            className="appearance-none rounded-md bg-transparent py-1 pr-6 pl-1 font-mono outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring [&>option]:bg-background [&>option]:text-foreground"
          >
            <option value="">Auto-detect</option>
            {languages.map((id) => (
              <option key={id} value={id}>
                {LANGUAGE_LABELS[id] ?? id}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-1 size-3.5" />
        </label>
      </div>
      <pre>
        <NodeViewContent<"code"> as="code" className={language ? `language-${language}` : undefined} />
      </pre>
    </NodeViewWrapper>
  );
}
