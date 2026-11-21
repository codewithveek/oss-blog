"use client";
import { MediaPicker } from "@/src/components/dashboard/media/media-picker";
import type { FilterParams, MediaResponse } from "@/src/types";

/** Older name for MediaPicker, kept for existing callers. */
export function MediaModal({
  isOpen,
  onClose,
  multiple = true,
  maxSelection,
  defaultFilters,
  onSelect,
}: {
  isOpen: boolean;
  onClose: () => void;
  multiple?: boolean;
  maxSelection?: number;
  defaultFilters?: Partial<FilterParams>;
  onSelect?: (media: MediaResponse | MediaResponse[]) => void;
}) {
  return (
    <MediaPicker
      open={isOpen}
      onClose={onClose}
      multiple={multiple && maxSelection !== 1}
      maxSelection={maxSelection}
      defaultFilters={defaultFilters}
      onSelect={(media) => onSelect?.(media)}
    />
  );
}
