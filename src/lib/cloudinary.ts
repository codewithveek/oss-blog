import "server-only";
import { v2 as cloudinary } from "cloudinary";
import type { UrlUploadProps } from "../types";
import type { CloudinaryResource } from "./media/cloudinary-record";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

export const generateSignature = (folder: string, timestamp: number) =>
  cloudinary.utils.api_sign_request({ timestamp, folder }, process.env.CLOUDINARY_API_SECRET!);

/**
 * Looks up an uploaded file on Cloudinary, so the library records what is
 * really stored there rather than what the browser says it uploaded.
 */
export async function getUploadedResource(publicId: string, resourceType: string) {
  if (!["image", "video", "raw"].includes(resourceType)) return null;
  try {
    return (await cloudinary.api.resource(publicId, { resource_type: resourceType })) as CloudinaryResource;
  } catch {
    return null;
  }
}

/** Public id from a custom file name: lowercase words joined by "-". */
const toPublicId = (name: string) =>
  name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export async function uploadFromUrl({ url, folder = "uploads", filename }: UrlUploadProps) {
  const publicId = filename ? toPublicId(filename) : "";
  try {
    return (await cloudinary.uploader.upload(url, {
      folder,
      resource_type: "auto",
      ...(publicId && { public_id: publicId, unique_filename: true }),
    })) as unknown as CloudinaryResource;
  } catch {
    throw new Error("Failed to upload file from URL");
  }
}
