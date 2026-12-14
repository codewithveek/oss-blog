"use client";
import type { Editor } from "@tiptap/react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  CodeIcon,
  HighlighterIcon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  Redo2Icon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { setTextBlock, useEditorToolbarState, type TextBlockType } from "@/src/hooks/use-editor-tools";
import { BlockInsertMenu } from "./block-insert-menu";
import { LinkPopover } from "./link-popover";
import { ToolbarButton } from "./toolbar-button";

const blockLabels: Record<TextBlockType, string> = {
  paragraph: "Text",
  "heading-2": "Heading",
  "heading-3": "Subheading",
  "heading-4": "Small heading",
  other: "Mixed",
};
const blockOptions = ["paragraph", "heading-2", "heading-3", "heading-4"] as const;

const alignments = [
  { value: "left", label: "Align left", icon: AlignLeftIcon },
  { value: "center", label: "Align center", icon: AlignCenterIcon },
  { value: "right", label: "Align right", icon: AlignRightIcon },
] as const;

function Divider() {
  return <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />;
}

/** Formatting bar above the post body. Scrolls sideways on small screens. */
export function EditorToolbar({ editor }: { editor: Editor }) {
  const state = useEditorToolbarState(editor);
  if (!state) return null;
  const chain = () => editor.chain().focus();

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      aria-orientation="horizontal"
      className="flex items-center gap-0.5 overflow-x-auto px-2 py-1.5 [scrollbar-width:none]"
    >
      <BlockInsertMenu editor={editor} />
      <Divider />

      <Select
        value={state.blockType}
        onValueChange={(value) => setTextBlock(editor, value as TextBlockType)}
      >
        <SelectTrigger
          aria-label="Text style"
          size="sm"
          className="h-8 w-36 shrink-0 border-transparent bg-transparent shadow-none hover:bg-muted"
        >
          <SelectValue>{(value: TextBlockType) => blockLabels[value]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {blockOptions.map((option) => (
            <SelectItem key={option} value={option}>
              {blockLabels[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Divider />

      <ToolbarButton label="Bold" shortcut="Mod+B" active={state.bold} onClick={() => chain().toggleBold().run()}>
        <BoldIcon />
      </ToolbarButton>
      <ToolbarButton label="Italic" shortcut="Mod+I" active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <ItalicIcon />
      </ToolbarButton>
      <ToolbarButton label="Underline" shortcut="Mod+U" active={state.underline} onClick={() => chain().toggleUnderline().run()}>
        <UnderlineIcon />
      </ToolbarButton>
      <ToolbarButton label="Strikethrough" shortcut="Mod+Shift+S" active={state.strike} onClick={() => chain().toggleStrike().run()}>
        <StrikethroughIcon />
      </ToolbarButton>
      <ToolbarButton label="Highlight" shortcut="Mod+Shift+H" active={state.highlight} onClick={() => chain().toggleHighlight().run()}>
        <HighlighterIcon />
      </ToolbarButton>
      <ToolbarButton label="Inline code" shortcut="Mod+E" active={state.code} onClick={() => chain().toggleCode().run()}>
        <CodeIcon />
      </ToolbarButton>
      <LinkPopover editor={editor} active={state.link} shortcut />
      <Divider />

      <ToolbarButton label="Bulleted list" shortcut="Mod+Shift+8" active={state.bulletList} onClick={() => chain().toggleBulletList().run()}>
        <ListIcon />
      </ToolbarButton>
      <ToolbarButton label="Numbered list" shortcut="Mod+Shift+7" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()}>
        <ListOrderedIcon />
      </ToolbarButton>
      <ToolbarButton label="Quote" shortcut="Mod+Shift+B" active={state.quote} onClick={() => chain().toggleBlockquote().run()}>
        <QuoteIcon />
      </ToolbarButton>
      <Divider />

      {alignments.map(({ value, label, icon: Icon }) => (
        <ToolbarButton
          key={value}
          label={label}
          active={state.align === value}
          onClick={() => chain().setTextAlign(value).run()}
        >
          <Icon />
        </ToolbarButton>
      ))}

      <div className="ml-auto flex shrink-0 items-center gap-0.5 pl-2">
        <ToolbarButton label="Undo" shortcut="Mod+Z" disabled={!state.canUndo} onClick={() => chain().undo().run()}>
          <Undo2Icon />
        </ToolbarButton>
        <ToolbarButton label="Redo" shortcut="Mod+Shift+Z" disabled={!state.canRedo} onClick={() => chain().redo().run()}>
          <Redo2Icon />
        </ToolbarButton>
      </div>
    </div>
  );
}
