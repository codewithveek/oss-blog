import type { MediaType } from "@/src/types";

export const MEDIA_TYPES = ["image", "video", "audio", "pdf", "doc"] as const satisfies readonly MediaType[];
const SORT_COLUMNS = ["created_at", "name", "size"] as const;
export const MAX_MEDIA_PAGE_SIZE = 60;
export const DEFAULT_MEDIA_FOLDER = "uploads";

export type MediaFilters = {
  page: number;
  limit: number;
  search?: string;
  type?: MediaType;
  folder?: string;
  sortBy: (typeof SORT_COLUMNS)[number];
  sortOrder: "asc" | "desc";
};

/** Reads list filters from a query string. Unknown values fall back to defaults. */
export function parseMediaFilters(params: URLSearchParams): MediaFilters {
  const type = params.get("type") as MediaType;
  const sortBy = params.get("sortBy") as MediaFilters["sortBy"];
  return {
    page: Math.max(1, Math.floor(Number(params.get("page"))) || 1),
    limit: Math.min(MAX_MEDIA_PAGE_SIZE, Math.max(1, Math.floor(Number(params.get("limit"))) || 20)),
    search: params.get("search")?.trim() || undefined,
    type: MEDIA_TYPES.includes(type) ? type : undefined,
    folder: params.get("folder")?.trim() || undefined,
    sortBy: SORT_COLUMNS.includes(sortBy) ? sortBy : "created_at",
    sortOrder: params.get("sortOrder") === "asc" ? "asc" : "desc",
  };
}

/** A folder name safe to sign for Cloudinary: letters, digits, "-", "_" and "/" only. */
export function sanitizeFolder(folder: string | null | undefined) {
  const cleaned = (folder ?? "").trim().replace(/^\/+|\/+$/g, "");
  return /^[\w-]+(\/[\w-]+)*$/.test(cleaned) && cleaned.length <= 64 ? cleaned : DEFAULT_MEDIA_FOLDER;
}

/** Fields people can change on a library item, with their limits. */
const EDITABLE_FIELDS = { name: 255, alt_text: 255, caption: 255 } as const;
export type MediaUpdate = Partial<Record<keyof typeof EDITABLE_FIELDS, string>>;

/** Keeps only editable text fields; returns null when a value is invalid. */
export function parseMediaUpdate(body: unknown): MediaUpdate | null {
  if (!body || typeof body !== "object") return null;
  const update: MediaUpdate = {};
  for (const [field, max] of Object.entries(EDITABLE_FIELDS) as [keyof MediaUpdate, number][]) {
    const value = (body as Record<string, unknown>)[field];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.length > max) return null;
    update[field] = value.trim();
  }
  if (update.name === "") return null;
  return Object.keys(update).length ? update : null;
}

/** True for http(s) URLs only; the URL import must not read other schemes. */
export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
