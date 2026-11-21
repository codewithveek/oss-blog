import type { MediaInsert, MediaType } from "@/src/types";

/** The fields of a Cloudinary upload or Admin API resource that the library uses. */
export type CloudinaryResource = {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format?: string;
  bytes: number;
  width?: number;
  height?: number;
  folder?: string;
  asset_folder?: string;
  original_filename?: string;
  duration?: number;
  is_audio?: boolean;
};

const AUDIO_FORMATS = ["mp3", "wav", "ogg", "m4a", "aac", "flac"];
const DOC_FORMATS = ["doc", "docx", "odt", "rtf", "txt"];

export function mediaTypeOf(resource: Pick<CloudinaryResource, "resource_type" | "format" | "is_audio">): MediaType {
  const format = resource.format?.toLowerCase() ?? "";
  if (format === "pdf") return "pdf";
  if (resource.resource_type === "image") return "image";
  if (resource.resource_type === "video") {
    return resource.is_audio || AUDIO_FORMATS.includes(format) ? "audio" : "video";
  }
  return DOC_FORMATS.includes(format) || resource.resource_type === "raw" ? "doc" : "image";
}

/** MIME type from Cloudinary's resource type and format (e.g. video/mp4, application/pdf). */
export function mimeTypeOf(resource: Pick<CloudinaryResource, "resource_type" | "format" | "is_audio" | "public_id">) {
  const format = (resource.format || resource.public_id.split(".").pop() || "").toLowerCase();
  const type = mediaTypeOf(resource);
  if (type === "pdf") return "application/pdf";
  if (type === "doc") return format === "docx"
    ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    : format === "doc" ? "application/msword" : `application/${format || "octet-stream"}`;
  if (format === "jpg") return "image/jpeg";
  if (format === "svg") return "image/svg+xml";
  if (type === "audio" && format === "mp3") return "audio/mpeg";
  return `${type}/${format}`;
}

/** Library record for a file stored on Cloudinary. */
export function mediaFromCloudinary(resource: CloudinaryResource, name?: string): MediaInsert {
  const fallbackName = resource.original_filename || resource.public_id.split("/").pop() || "Untitled";
  const finalName = (name?.trim() || fallbackName).slice(0, 255);
  return {
    name: finalName,
    url: resource.secure_url,
    type: mediaTypeOf(resource),
    size: resource.bytes,
    mime_type: mimeTypeOf(resource),
    width: resource.width ?? null,
    height: resource.height ?? null,
    folder: resource.asset_folder || resource.folder || resource.public_id.split("/").slice(0, -1).join("/") || null,
    alt_text: "",
    caption: null,
  };
}
