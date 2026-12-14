"use client";
import { useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { parseTweetUrl, parseYouTubeId } from "@/src/lib/editor/embeds";
import { normalizeLinkHref } from "@/src/lib/editor/links";
import { moveCursorPastSelectedBlock } from "@/src/lib/editor/selection";
import { useEditorDialogStore, type EditorDialog } from "@/src/state/editor-dialogs";
import { usePenstackEditorStore } from "@/src/state/penstack-editor";
import type { MediaResponse } from "@/src/types";

export type TextBlockType = "paragraph" | "heading-2" | "heading-3" | "heading-4" | "other";
export type TextAlignment = "left" | "center" | "right";

function blockTypeOf(editor: Editor): TextBlockType {
  if (editor.isActive("paragraph")) return "paragraph";
  for (const level of [2, 3, 4] as const) {
    if (editor.isActive("heading", { level })) return `heading-${level}`;
  }
  return "other";
}

/** What the toolbar shows as active, recomputed only when it changes. */
export function useEditorToolbarState(editor: Editor | null) {
  return useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return null;
      return {
        blockType: blockTypeOf(e),
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        underline: e.isActive("underline"),
        strike: e.isActive("strike"),
        code: e.isActive("code"),
        highlight: e.isActive("highlight"),
        link: e.isActive("link"),
        bulletList: e.isActive("bulletList"),
        orderedList: e.isActive("orderedList"),
        quote: e.isActive("blockquote"),
        codeBlock: e.isActive("codeBlock"),
        align: (["center", "right"] as const).find((value) => e.isActive({ textAlign: value })) ?? "left",
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  });
}

/** Turns the current block into text or a heading. */
export function setTextBlock(editor: Editor, type: TextBlockType) {
  const chain = editor.chain().focus();
  if (type === "paragraph") chain.setParagraph().run();
  else if (type !== "other") chain.setNode("heading", { level: Number(type.split("-")[1]) }).run();
}

/** Add, change or remove the link on the selection, from a small form. */
export function useLinkEditor(editor: Editor | null) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [newTab, setNewTab] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = () => {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setOpen(false);
  };

  return {
    open,
    value,
    newTab,
    error,
    hasLink: !!editor?.isActive("link"),
    setValue: (next: string) => {
      setValue(next);
      setError(null);
    },
    setNewTab,
    onOpenChange: (next: boolean) => {
      if (next && editor) {
        const attrs = editor.getAttributes("link");
        setValue(attrs.href ?? "");
        setNewTab(attrs.target === "_blank");
        setError(null);
      }
      setOpen(next);
    },
    remove,
    apply: () => {
      if (!editor) return;
      if (!value.trim()) return remove();
      const href = normalizeLinkHref(value);
      if (!href) {
        setError("Enter a web address (example.com), a page path (/about) or an email.");
        return;
      }
      const attrs = { href, target: newTab ? "_blank" : null };
      const chain = editor.chain().focus().extendMarkRange("link");
      if (editor.state.selection.empty && !editor.isActive("link")) {
        // Nothing selected: insert the address itself as the link text.
        chain
          .insertContent({ type: "text", text: value.trim(), marks: [{ type: "link", attrs }] })
          .run();
      } else {
        chain.setLink(attrs).run();
      }
      setOpen(false);
    },
  };
}

/** Opens a block's dialog from the toolbar. */
export function openEditorDialog(dialog: EditorDialog) {
  useEditorDialogStore.getState().open(dialog);
}

/** The dialogs blocks open (media, YouTube, X) and what they insert. */
export function useEditorInsertDialogs() {
  const dialog = useEditorDialogStore((state) => state.dialog);
  const close = useEditorDialogStore((state) => state.close);
  const editor = usePenstackEditorStore((state) => state.editor);

  return {
    dialog,
    close,
    insertMedia: (selection: MediaResponse | MediaResponse[]) => {
      if (!editor) return;
      const files = Array.isArray(selection) ? selection : [selection];
      const chain = editor.chain().focus();
      for (const file of files) {
        if (file.type === "image" || file.type === "video") {
          chain.insertMedia({
            url: file.url,
            type: file.type,
            alt: file.alt_text || "",
            caption: file.caption || "",
            width: file.width,
            height: file.height,
          });
        } else {
          // Documents and audio go in as a link to the file.
          chain.insertContent({
            type: "paragraph",
            content: [{ type: "text", text: file.name, marks: [{ type: "link", attrs: { href: file.url } }] }],
          });
        }
      }
      chain.run();
      moveCursorPastSelectedBlock(editor);
      close();
    },
    /** Inserts the embed, or returns why the link can't be used. */
    insertEmbed: (kind: "youtube" | "tweet", url: string): string | null => {
      if (!editor) return "The editor isn't ready yet.";
      if (kind === "youtube") {
        const videoId = parseYouTubeId(url);
        if (!videoId) return "That doesn't look like a YouTube link.";
        editor.chain().focus().insertYouTube(videoId).run();
        moveCursorPastSelectedBlock(editor);
      } else {
        const tweet = parseTweetUrl(url);
        if (!tweet) return "Paste a link to a post, like x.com/name/status/123…";
        editor.chain().focus().insertTweet(tweet.tweetId, tweet.username).run();
        moveCursorPastSelectedBlock(editor);
      }
      close();
      return null;
    },
  };
}
