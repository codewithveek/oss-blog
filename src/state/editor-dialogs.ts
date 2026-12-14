import { create } from "zustand";

/** Dialogs a block opens to collect what it needs before inserting. */
export type EditorDialog = "media" | "youtube" | "tweet";

type EditorDialogState = {
  dialog: EditorDialog | null;
  open: (dialog: EditorDialog) => void;
  close: () => void;
};

export const useEditorDialogStore = create<EditorDialogState>((set) => ({
  dialog: null,
  open: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}));
