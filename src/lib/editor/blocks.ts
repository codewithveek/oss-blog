import type { ChainedCommands, Editor, Range } from "@tiptap/core";
import {
  CircleAlertIcon,
  CodeIcon,
  Heading2Icon,
  Heading3Icon,
  Heading4Icon,
  ImageIcon,
  InfoIcon,
  LayoutListIcon,
  LightbulbIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  PilcrowIcon,
  QuoteIcon,
  TableIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react";
import { FaXTwitter, FaYoutube } from "react-icons/fa6";
import type { CalloutVariant } from "@/src/components/content/callout";
import { useEditorDialogStore, type EditorDialog } from "@/src/state/editor-dialogs";

export type BlockGroup = "Basic" | "Callouts" | "Media" | "Advanced";

export type EditorBlock = {
  id: string;
  title: string;
  description: string;
  group: BlockGroup;
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  /** Extra words people might type to find it. */
  keywords: string[];
  /** Typed Markdown that does the same, shown as a hint. */
  shortcut?: string;
  /** Inserts the block, replacing `range` (the typed "/query") when given. */
  run: (editor: Editor, range?: Range) => void;
};

/** A focused chain that first removes the slash command text, if any. */
function start(editor: Editor, range?: Range): ChainedCommands {
  const chain = editor.chain().focus();
  return range ? chain.deleteRange(range) : chain;
}

/** Clears the "/query" and opens a dialog that inserts the block. */
function openDialog(dialog: EditorDialog) {
  return (editor: Editor, range?: Range) => {
    start(editor, range).run();
    useEditorDialogStore.getState().open(dialog);
  };
}

function callout(variant: CalloutVariant, title: string, description: string, icon: LucideIcon, keywords: string[]): EditorBlock {
  return {
    id: `callout-${variant}`,
    title,
    description,
    group: "Callouts",
    icon,
    keywords: ["callout", "aside", "box", ...keywords],
    run: (editor, range) => start(editor, range).setParagraph().wrapIn("blockquote", { variant }).run(),
  };
}

/**
 * Everything that can be inserted into a post. The slash menu and the
 * toolbar's insert menu both read this list, so they always match.
 */
export const EDITOR_BLOCKS: EditorBlock[] = [
  {
    id: "paragraph",
    title: "Text",
    description: "Plain paragraph",
    group: "Basic",
    icon: PilcrowIcon,
    keywords: ["paragraph", "body", "p"],
    run: (editor, range) => start(editor, range).setParagraph().run(),
  },
  {
    id: "heading-2",
    title: "Heading",
    description: "Section title",
    group: "Basic",
    icon: Heading2Icon,
    keywords: ["h2", "title", "section"],
    shortcut: "##",
    run: (editor, range) => start(editor, range).setNode("heading", { level: 2 }).run(),
  },
  {
    id: "heading-3",
    title: "Subheading",
    description: "Smaller section title",
    group: "Basic",
    icon: Heading3Icon,
    keywords: ["h3", "subtitle"],
    shortcut: "###",
    run: (editor, range) => start(editor, range).setNode("heading", { level: 3 }).run(),
  },
  {
    id: "heading-4",
    title: "Small heading",
    description: "Minor title",
    group: "Basic",
    icon: Heading4Icon,
    keywords: ["h4"],
    shortcut: "####",
    run: (editor, range) => start(editor, range).setNode("heading", { level: 4 }).run(),
  },
  {
    id: "bullet-list",
    title: "Bulleted list",
    description: "Simple list",
    group: "Basic",
    icon: ListIcon,
    keywords: ["ul", "unordered", "points"],
    shortcut: "-",
    run: (editor, range) => start(editor, range).toggleBulletList().run(),
  },
  {
    id: "ordered-list",
    title: "Numbered list",
    description: "List with numbers",
    group: "Basic",
    icon: ListOrderedIcon,
    keywords: ["ol", "ordered", "steps"],
    shortcut: "1.",
    run: (editor, range) => start(editor, range).toggleOrderedList().run(),
  },
  {
    id: "quote",
    title: "Quote",
    description: "Quoted text",
    group: "Basic",
    icon: QuoteIcon,
    keywords: ["blockquote", "citation"],
    shortcut: ">",
    run: (editor, range) => start(editor, range).setParagraph().wrapIn("blockquote", { variant: "plain" }).run(),
  },
  {
    id: "divider",
    title: "Divider",
    description: "Line between sections",
    group: "Basic",
    icon: MinusIcon,
    keywords: ["hr", "rule", "separator", "line"],
    shortcut: "---",
    run: (editor, range) => start(editor, range).setHorizontalRule().run(),
  },
  callout("info", "Note", "Highlight useful context", InfoIcon, ["info", "note"]),
  callout("success", "Tip", "Share a helpful hint", LightbulbIcon, ["tip", "success", "hint"]),
  callout("warning", "Warning", "Flag something to watch", TriangleAlertIcon, ["warning", "caution"]),
  callout("danger", "Important", "Must-read information", CircleAlertIcon, ["danger", "important", "error"]),
  {
    id: "media",
    title: "Image or video",
    description: "Upload or pick from the library",
    group: "Media",
    icon: ImageIcon,
    keywords: ["image", "photo", "picture", "video", "upload", "media", "gif"],
    run: openDialog("media"),
  },
  {
    id: "youtube",
    title: "YouTube",
    description: "Embed a video",
    group: "Media",
    icon: FaYoutube,
    keywords: ["video", "embed", "youtube"],
    run: openDialog("youtube"),
  },
  {
    id: "tweet",
    title: "Post on X",
    description: "Embed a tweet",
    group: "Media",
    icon: FaXTwitter,
    keywords: ["twitter", "tweet", "x", "embed", "social"],
    run: openDialog("tweet"),
  },
  {
    id: "code",
    title: "Code",
    description: "Code with highlighting",
    group: "Advanced",
    icon: CodeIcon,
    keywords: ["codeblock", "snippet", "pre", "programming"],
    shortcut: "```",
    run: (editor, range) => start(editor, range).setCodeBlock().run(),
  },
  {
    id: "table",
    title: "Table",
    description: "Rows and columns",
    group: "Advanced",
    icon: TableIcon,
    keywords: ["grid", "columns", "rows"],
    run: (editor, range) => start(editor, range).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    id: "post-cards",
    title: "Related posts",
    description: "Link to other posts",
    group: "Advanced",
    icon: LayoutListIcon,
    keywords: ["posts", "read next", "links", "cards", "related"],
    run: (editor, range) => start(editor, range).insertPostCard().run(),
  },
];

export const BLOCK_GROUPS: BlockGroup[] = ["Basic", "Callouts", "Media", "Advanced"];

/**
 * Blocks matching what was typed after "/", best matches first: title
 * starts, then word starts, then keyword matches.
 */
export function filterBlocks(query: string, blocks: EditorBlock[] = EDITOR_BLOCKS) {
  const q = query.trim().toLowerCase();
  if (!q) return blocks;
  const scored = blocks
    .map((block, index) => {
      const title = block.title.toLowerCase();
      const words = title.split(/\s+/);
      let score = 0;
      if (title.startsWith(q)) score = 4;
      else if (words.some((word) => word.startsWith(q))) score = 3;
      else if (block.keywords.some((keyword) => keyword.startsWith(q))) score = 2;
      else if (title.includes(q) || block.keywords.some((keyword) => keyword.includes(q))) score = 1;
      return { block, score, index };
    })
    .filter((entry) => entry.score > 0);
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((entry) => entry.block);
}
