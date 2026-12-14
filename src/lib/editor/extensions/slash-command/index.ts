import { Extension } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import { ReactRenderer } from "@tiptap/react";
import Suggestion from "@tiptap/suggestion";
import { SlashMenu, type SlashMenuHandle, type SlashMenuProps } from "@/src/components/editor/slash-menu";
import { filterBlocks, type EditorBlock } from "../../blocks";

export const slashCommandKey = new PluginKey("slashCommand");

/**
 * Typing "/" opens a menu of blocks (see lib/editor/blocks). Keep typing to
 * filter it; arrows and Enter pick one, Escape closes it. It stays out of
 * code blocks and inline code, where a slash is just a slash.
 */
export const SlashCommand = Extension.create({
  name: "slashCommand",

  addProseMirrorPlugins() {
    return [
      Suggestion<EditorBlock, EditorBlock>({
        editor: this.editor,
        pluginKey: slashCommandKey,
        char: "/",
        allowSpaces: false,
        placement: "bottom-start",
        offset: { mainAxis: 8 },
        allow: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);
          if ($from.parent.type.spec.code) return false;
          return !$from.marks().some((mark) => mark.type.name === "code");
        },
        items: ({ query }) => filterBlocks(query),
        command: ({ editor, range, props: block }) => block.run(editor, range),
        render: () => {
          let renderer: ReactRenderer<SlashMenuHandle, SlashMenuProps> | null = null;
          let unmount: (() => void) | null = null;

          return {
            onStart: (props) => {
              renderer = new ReactRenderer(SlashMenu, {
                props: { items: props.items, query: props.query, onSelect: props.command },
                editor: props.editor,
              });
              unmount = props.mount(renderer.element as HTMLElement);
            },
            onUpdate: (props) => {
              renderer?.updateProps({ items: props.items, query: props.query, onSelect: props.command });
            },
            onKeyDown: ({ event }) => renderer?.ref?.onKeyDown(event) ?? false,
            onExit: () => {
              unmount?.();
              renderer?.destroy();
              unmount = null;
              renderer = null;
            },
          };
        },
      }),
    ];
  },
});
