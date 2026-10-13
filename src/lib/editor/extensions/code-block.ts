import {
  nodePasteRule,
  ReactNodeViewRenderer,
  textPasteRule,
} from "@tiptap/react";
import { PenstackCodeblockComponent } from "../nodes/PenstackCodeBlock";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";

export const backtickInputRegex = /^```([a-z]+)?[\s\n]/;

export const tildeInputRegex = /^~~~([a-z]+)?[\s\n]/;
export const PenstackCodeblock = CodeBlockLowlight.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      language: {
        default: null,
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(PenstackCodeblockComponent);
  },
  addCommands() {
    return {
      ...this.parent?.(),

    };
  },
  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      "Mod-Shift-c": () => this.editor.commands.toggleCodeBlock(),
    };
  },
});
PenstackCodeblock.name = "PenstackCodeBlock";
