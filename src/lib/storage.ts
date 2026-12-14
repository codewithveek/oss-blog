import "server-only";
import { MediaUploader } from "@fluxmedia/core";
import { R2Provider } from "@fluxmedia/r2";

/**
 * File storage: a Cloudflare R2 bucket through FluxMedia. Files are served
 * from R2_PUBLIC_URL (an r2.dev address or a custom domain on the bucket),
 * because articles show them to everyone.
 */
const env = () => ({
  accountId: process.env.R2_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID,
  bucket: process.env.R2_BUCKET,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  publicUrl: process.env.R2_PUBLIC_URL?.replace(/\/+$/, ""),
});

export function isStorageConfigured() {
  const { accountId, bucket, accessKeyId, secretAccessKey, publicUrl } = env();
  return Boolean(accountId && bucket && accessKeyId && secretAccessKey && publicUrl);
}

export const STORAGE_NOT_CONFIGURED =
  "Uploads aren't set up. Add R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_PUBLIC_URL.";

let uploader: MediaUploader | null = null;

/** The shared uploader. Call isStorageConfigured() first. */
export function getUploader() {
  if (!uploader) {
    const config = env();
    uploader = new MediaUploader(
      new R2Provider({
        accountId: config.accountId!,
        bucket: config.bucket!,
        accessKeyId: config.accessKeyId!,
        secretAccessKey: config.secretAccessKey!,
        publicUrl: config.publicUrl!,
      })
    );
  }
  return uploader;
}

/** True when a URL points into our bucket's public address. */
export function isStorageUrl(url: string) {
  const { publicUrl } = env();
  return Boolean(publicUrl && url.startsWith(`${publicUrl}/`));
}

/** Storage key for a public file URL (the part after R2_PUBLIC_URL). */
export function storageKeyFromUrl(url: string) {
  const { publicUrl } = env();
  if (!publicUrl || !url.startsWith(`${publicUrl}/`)) return null;
  return decodeURIComponent(url.slice(publicUrl.length + 1).split(/[?#]/)[0]);
}
