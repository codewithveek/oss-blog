import type { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";

/**
 * After inserting a block (image, embed), the block itself is selected, so
 * the next keystroke would replace it. Put the cursor in the paragraph
 * after it instead, adding one when the block is last or followed by
 * another block.
 */
export function moveCursorPastSelectedBlock(editor: Editor) {
  const { state, view } = editor;
  if (!(state.selection instanceof NodeSelection)) return;
  const end = state.selection.to;
  const next = state.doc.resolve(end).nodeAfter;
  const tr = state.tr;
  if (!next?.isTextblock) tr.insert(end, state.schema.nodes.paragraph.create());
  tr.setSelection(TextSelection.create(tr.doc, end + 1)).scrollIntoView();
  view.dispatch(tr);
  view.focus();
}
