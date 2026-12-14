import type { MediaType } from "@/src/types";

/** Largest file people can upload. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * File types the library accepts, by MIME type. SVG is left out on purpose:
 * it can carry scripts, and files are served from a public bucket.
 */
export const UPLOAD_TYPES: Record<string, MediaType> = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/gif": "image",
  "image/avif": "image",
  "video/mp4": "video",
  "video/webm": "video",
  "video/quicktime": "video",
  "audio/mpeg": "audio",
  "audio/mp4": "audio",
  "audio/wav": "audio",
  "audio/x-wav": "audio",
  "audio/ogg": "audio",
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "doc",
};
export const UPLOAD_MIME_TYPES = Object.keys(UPLOAD_TYPES);

/** Library type for a MIME type, or null when uploads of it aren't allowed. */
export function mediaTypeForMime(mime: string | null | undefined): MediaType | null {
  const base = (mime ?? "").split(";")[0].trim().toLowerCase();
  return UPLOAD_TYPES[base] ?? null;
}

/** Folder for new uploads: uploads/2026/12. */
export function uploadFolder(date = new Date()) {
  return `uploads/${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Only keys our signing endpoint hands out can be added to the library, so
 * nobody can register another object in the bucket.
 */
export function isUploadKey(key: unknown): key is string {
  // The file name part matches FluxMedia's sanitized key segments.
  return typeof key === "string" && /^uploads\/\d{4}\/\d{2}\/[\p{L}\p{N}._-]+$/u.test(key) && !key.includes("..");
}

/** A dimension sent by the browser: a whole number of pixels or nothing. */
export function parseDimension(value: unknown) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number <= 100_000 ? number : null;
}
