"use client";
import type { FC, PropsWithChildren } from "react";
import type { Editor } from "@tiptap/react";
import { MediaPicker } from "@/src/components/dashboard/media/media-picker";
import type { FilterParams, MediaResponse } from "@/src/types";

interface MediaInsertProps {
  editor: Editor;
  isOpen: boolean;
  onClose: () => void;
  maxSelection?: number;
  defaultFilters?: Partial<FilterParams>;
}

/** Picks images from the library and inserts them at the cursor. */
export const MediaInsert: FC<PropsWithChildren<MediaInsertProps>> = ({
  editor,
  isOpen,
  onClose,
  maxSelection,
  children,
  defaultFilters = {},
}) => {
  const insert = (selection: MediaResponse | MediaResponse[]) => {
    const chain = editor.chain().focus();
    for (const media of Array.isArray(selection) ? selection : [selection]) {
      chain.setImage({ src: media.url, alt: media.alt_text || media.name, title: media.caption ?? undefined });
    }
    chain.run();
  };

  return (
    <>
      <MediaPicker
        open={isOpen}
        onClose={onClose}
        multiple
        maxSelection={maxSelection}
        defaultFilters={{ type: "image", ...defaultFilters }}
        title="Insert images"
        onSelect={insert}
      />
      {children}
    </>
  );
};
