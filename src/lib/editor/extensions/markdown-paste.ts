import { Extension, generateJSON } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Slice } from "@tiptap/pm/model";
import { marked, Token, Tokens } from "marked";

export function markdownToHtml(markdown: string): string {
  marked.setOptions({
    breaks: true,
    gfm: true,
    pedantic: false,
    renderer: createCustomRenderer(), // Use custom renderer for headings
  });

  try {
    const parsedHtml = marked.parse(markdown, { async: false }) as string;

    return parsedHtml;
  } catch (error) {
    console.error("Markdown conversion error:", error);
    return markdown;
  }
}

function createCustomRenderer() {
  const renderer = new marked.Renderer();

  renderer.heading = function ({ depth, text }: Tokens.Heading) {
    return `<h${depth} level="${depth}">${text}</h${depth}>`;
  };

  return renderer;
}

export const MarkdownPasteExtension = Extension.create({
  name: "markdownPaste",
  priority: 1,
  addPasteRules() {
    return [...(this.parent?.() || [])];
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("markdownPaste"),
        props: {
          handlePaste: (view, event, slice) => {
            const clipboardData = event.clipboardData;
            if (!clipboardData) return false;

            const pastedText = clipboardData.getData("text/plain");

            if (isLikelyMarkdown(pastedText)) {
              const htmlContent = markdownToHtml(pastedText);

              const extensions = this.editor.extensionManager.extensions;
              const txtJson = generateJSON(htmlContent, extensions);

              const htmlSlice = Slice.fromJSON(view.state.schema, {
                content: txtJson?.content,
              });

              view.dispatch(view.state.tr.replaceSelection(htmlSlice));

              return true;
            }
            return false;
          },
        },
      }),
    ];
  },
});

function isLikelyMarkdown(text: string): boolean {
  const markdownPatterns = [
    /^(#{1,6})\s(.+)$/gm,
    /^\*{1,2}\s/,
    /^-{3,}$/,
    /^\d+\.\s/,
    /^>\s/,
    /\[.*\]\(.*\)/,
    /`{1,3}[^`\n]+~{3}/,
    /^\s*```\s*[\w-]*\s*[\s\S]*?\s*```\s*$/,
    /^~~~([a-z]+)?\s*[\s\S]*?\s*~~~/,
    /\*\*.*\*\*/,
    /\*.*\*/,
    /^\|(.+\|)+$/,
    /^(\|:?-+:?\|)+$/,
    /^\s*\|.*\|\s*$/,
    /^\s*\|-+\|(-+\|)*\s*$/,
    /!\[.*?\]\(.*?\)/, // Markdown image
  ];

  return markdownPatterns.some((pattern) => pattern.test(text));
}
