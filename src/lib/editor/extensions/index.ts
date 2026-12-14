import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import Typography from "@tiptap/extension-typography";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";
import PenstackBlockquote from "./blockquote";
import { PenstackCodeblock } from "./code-block";
import { PenstackHeadingExtension } from "./heading";
import { MarkdownPasteExtension } from "./markdown-paste";
import { MediaExtension } from "./media";
import { PostCardExtension } from "./mini-post-card";
import { SlashCommand } from "./slash-command";
import { TableOfContents } from "./table-of-content";
import { PenstackTwitterExtension } from "./tweet-embed";
import { PenstackYouTubeExtension } from "./youtube-embed";

/** Everything the post editor understands. TipTap's own extensions where they fit. */
export function createEditorExtensions() {
  return [
    StarterKit.configure({
      // Replaced by Penstack versions below.
      heading: false,
      codeBlock: false,
      blockquote: false,
      link: false,
      dropcursor: { color: "var(--brand)", width: 2 },
    }),
    PenstackHeadingExtension,
    PenstackBlockquote,
    PenstackCodeblock,
    Link.configure({
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
      HTMLAttributes: { rel: "noopener noreferrer" },
    }),
    Highlight,
    Typography,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Image,
    Table.configure({ resizable: true }),
    TableRow,
    TableHeader,
    TableCell,
    MediaExtension,
    PostCardExtension,
    PenstackYouTubeExtension,
    PenstackTwitterExtension,
    TableOfContents,
    MarkdownPasteExtension,
    CharacterCount,
    Placeholder.configure({
      includeChildren: false,
      placeholder: ({ node }) =>
        node.type.name === "heading" ? "Heading" : "Write, or press / to add a block…",
    }),
    SlashCommand,
  ];
}
