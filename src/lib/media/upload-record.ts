import type { MediaInsert, MediaType } from "@/src/types";
import { mediaTypeForMime } from "./upload-rules";

/** What the storage reports for a stored file (FluxMedia's UploadResult). */
export type StoredFile = {
  storageKey?: string;
  id: string;
  url: string;
  publicUrl?: string;
  size: number;
  contentType?: string;
  width?: number;
  height?: number;
};

/**
 * Library record for a file in storage. Size and type come from storage;
 * width and height come from the browser for images (R2 doesn't read them)
 * and are only shown as information.
 */
export function mediaFromStoredFile(
  file: StoredFile,
  details: { name?: string; width?: number | null; height?: number | null } = {}
): (MediaInsert & { type: MediaType }) | null {
  const type = mediaTypeForMime(file.contentType);
  if (!type) return null;
  const key = file.storageKey || file.id;
  const fallbackName = key.split("/").pop()?.replace(/-[A-Za-z0-9]{8}(?=\.[^.]+$|$)/, "") || "Untitled";
  const visual = type === "image" || type === "video";
  return {
    name: (details.name?.trim() || fallbackName).slice(0, 255),
    url: file.publicUrl || file.url,
    type,
    size: file.size,
    mime_type: file.contentType!.split(";")[0].trim().toLowerCase(),
    width: visual ? (details.width ?? file.width ?? null) : null,
    height: visual ? (details.height ?? file.height ?? null) : null,
    folder: key.split("/").slice(0, -1).join("/") || null,
    alt_text: "",
    caption: null,
  };
}
