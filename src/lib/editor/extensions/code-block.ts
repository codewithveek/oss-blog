import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { common, createLowlight } from "lowlight";
import { CodeBlockNodeView } from "@/src/components/editor/nodes/code-block-node";

/** Code block with syntax highlighting (lowlight's common languages). */
export const PenstackCodeblock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockNodeView);
  },
  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      "Mod-Alt-c": () => this.editor.commands.toggleCodeBlock(),
    };
  },
}).configure({ lowlight: createLowlight(common), defaultLanguage: null });
