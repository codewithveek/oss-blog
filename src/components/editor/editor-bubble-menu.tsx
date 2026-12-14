"use client";
import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { NodeSelection } from "@tiptap/pm/state";
import { BoldIcon, CodeIcon, HighlighterIcon, ItalicIcon, StrikethroughIcon, UnderlineIcon } from "lucide-react";
import { useEditorToolbarState } from "@/src/hooks/use-editor-tools";
import { LinkPopover } from "./link-popover";
import { ToolbarButton } from "./toolbar-button";

/** Formatting that appears over selected text. */
export function EditorBubbleMenu({ editor }: { editor: Editor }) {
  const state = useEditorToolbarState(editor);
  const chain = () => editor.chain().focus();

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: "top", offset: 8, flip: true }}
      shouldShow={({ editor: current, state: editorState, from, to }) => {
        if (!current.isEditable || from === to) return false;
        if (editorState.selection instanceof NodeSelection) return false;
        if (current.isActive("codeBlock")) return false;
        return editorState.doc.textBetween(from, to).trim().length > 0;
      }}
      className="flex items-center gap-0.5 rounded-lg border bg-popover p-1 shadow-lg"
    >
      {state && (
        <>
          <ToolbarButton label="Bold" shortcut="Mod+B" active={state.bold} onClick={() => chain().toggleBold().run()}>
            <BoldIcon />
          </ToolbarButton>
          <ToolbarButton label="Italic" shortcut="Mod+I" active={state.italic} onClick={() => chain().toggleItalic().run()}>
            <ItalicIcon />
          </ToolbarButton>
          <ToolbarButton label="Underline" shortcut="Mod+U" active={state.underline} onClick={() => chain().toggleUnderline().run()}>
            <UnderlineIcon />
          </ToolbarButton>
          <ToolbarButton label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()}>
            <StrikethroughIcon />
          </ToolbarButton>
          <ToolbarButton label="Highlight" active={state.highlight} onClick={() => chain().toggleHighlight().run()}>
            <HighlighterIcon />
          </ToolbarButton>
          <ToolbarButton label="Inline code" active={state.code} onClick={() => chain().toggleCode().run()}>
            <CodeIcon />
          </ToolbarButton>
          <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
          <LinkPopover editor={editor} active={state.link} />
        </>
      )}
    </BubbleMenu>
  );
}
