"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UploadClientError, useMediaUploadQueue, type UploadQueueItem } from "@fluxmedia/react";
import { toast } from "sonner";
import { withBasePath } from "@/src/lib/base-path";
import { MAX_UPLOAD_BYTES, UPLOAD_MIME_TYPES } from "@/src/lib/media/upload-rules";
import { addUploadToLibrary, uploadMediaFromUrl } from "@/src/services/media";
import type { MediaResponse } from "@/src/types";

export { MAX_UPLOAD_BYTES };

export type QueuedFile = {
  id: string;
  file: File;
  preview?: string;
  progress: number;
  status: "waiting" | "uploading" | "saving" | "done" | "failed";
  error?: string;
};

type Options = { onUploaded?: (media: MediaResponse[]) => void };

/** Wording for upload errors people can act on. */
function describeError(error: Error | null) {
  if (!error) return "Upload failed.";
  if (error instanceof UploadClientError) {
    if (error.kind === "network") return "Storage couldn't be reached. Check your connection and the bucket's CORS rule.";
    if (error.kind === "validation") return error.message.includes("size") ? "This file is larger than 10 MB." : "This file type isn't supported.";
    if (error.status === 401) return "You can't upload files.";
  }
  return error.message || "Upload failed.";
}

/** Thumbnail object URLs for queued images, one per file. */
const previewUrls = new WeakMap<File, string>();
function previewFor(file: File) {
  if (!file.type.startsWith("image/")) return undefined;
  let url = previewUrls.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    previewUrls.set(file, url);
  }
  return url;
}
function releasePreview(file: File) {
  const url = previewUrls.get(file);
  if (url) URL.revokeObjectURL(url);
  previewUrls.delete(file);
}

/** Width and height of an image or video, read in the browser (R2 doesn't). */
function readDimensions(file: File): Promise<{ width?: number; height?: number }> {
  const kind = file.type.split("/")[0];
  if (kind !== "image" && kind !== "video") return Promise.resolve({});
  const url = URL.createObjectURL(file);
  return new Promise<{ width?: number; height?: number }>((resolve) => {
    const done = (width?: number, height?: number) => resolve(width && height ? { width, height } : {});
    if (kind === "image") {
      const image = new Image();
      image.onload = () => done(image.naturalWidth, image.naturalHeight);
      image.onerror = () => done();
      image.src = url;
    } else {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => done(video.videoWidth, video.videoHeight);
      video.onerror = () => done();
      video.src = url;
    }
  }).finally(() => URL.revokeObjectURL(url));
}

/**
 * Drop-zone queue. FluxMedia uploads each file straight to R2 with a signed
 * URL from our server; each finished file is then added to the library.
 */
export function useMediaUpload({ onUploaded }: Options = {}) {
  const queryClient = useQueryClient();
  const queue = useMediaUploadQueue(
    {
      mode: "signed",
      signUrlEndpoint: withBasePath("/api/upload/sign"),
      accept: UPLOAD_MIME_TYPES,
      maxSize: MAX_UPLOAD_BYTES,
    },
    { concurrency: 3 }
  );

  // Library step per queue item: "saving" → "saved", or an error message.
  const [saved, setSaved] = useState<Record<string, "saving" | "saved" | { error: string }>>({});
  const started = useRef(new Set<string>());
  const batch = useRef<MediaResponse[]>([]);
  // Free thumbnails of files that left the queue, and all of them on unmount.
  const shown = useRef(new Set<File>());
  useEffect(() => {
    const current = new Set(queue.items.map((item) => item.file));
    for (const file of shown.current) if (!current.has(file)) releasePreview(file);
    shown.current = current;
  }, [queue.items]);
  useEffect(() => () => shown.current.forEach(releasePreview), []);

  // Add each uploaded file to the library once.
  useEffect(() => {
    for (const item of queue.items) {
      if (item.status !== "done" || !item.result || started.current.has(item.id)) continue;
      started.current.add(item.id);
      setSaved((prev) => ({ ...prev, [item.id]: "saving" }));
      const { result, file } = item;
      readDimensions(file)
        .then((size) =>
          addUploadToLibrary({ storageKey: result.storageKey || result.id, name: file.name.replace(/\.[^.]+$/, ""), ...size })
        )
        .then((media) => {
          batch.current.push(media);
          setSaved((prev) => ({ ...prev, [item.id]: "saved" }));
        })
        .catch((error: Error) => setSaved((prev) => ({ ...prev, [item.id]: { error: error.message } })));
    }
  }, [queue.items]);

  const items: QueuedFile[] = useMemo(
    () =>
      queue.items
        .filter((item) => item.status !== "cancelled")
        .map((item: UploadQueueItem) => {
          const step = saved[item.id];
          const base = { id: item.id, file: item.file, preview: previewFor(item.file), progress: item.progress };
          if (item.status === "error") return { ...base, status: "failed" as const, error: describeError(item.error) };
          if (item.status === "pending") return { ...base, status: "waiting" as const };
          if (item.status === "uploading") return { ...base, status: "uploading" as const };
          if (typeof step === "object") return { ...base, status: "failed" as const, error: step.error };
          return { ...base, status: step === "saved" ? ("done" as const) : ("saving" as const) };
        }),
    [queue.items, saved]
  );

  const isBusy = items.some((item) => item.status === "uploading" || item.status === "saving");

  // When a run finishes, report it and drop the finished files.
  const wasBusy = useRef(false);
  useEffect(() => {
    if (isBusy) {
      wasBusy.current = true;
      return;
    }
    if (!wasBusy.current) return;
    wasBusy.current = false;
    const uploaded = batch.current;
    batch.current = [];
    if (uploaded.length) {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      queryClient.invalidateQueries({ queryKey: ["media-folders"] });
      toast.success(uploaded.length === 1 ? "1 file uploaded" : `${uploaded.length} files uploaded`);
      onUploaded?.(uploaded);
      items.filter((item) => item.status === "done").forEach((item) => queue.remove(item.id));
    }
    if (items.some((item) => item.status === "failed")) toast.error("Some files couldn't be uploaded.");
  }, [isBusy, items, onUploaded, queryClient, queue]);

  const dropzone = useDropzone({ onDrop: (files) => queue.add(files) });

  const retry = (item: QueuedFile) => {
    const step = saved[item.id];
    if (typeof step === "object") {
      // Uploaded but not added to the library: try the library step again.
      started.current.delete(item.id);
      setSaved((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    } else queue.retry(item.id);
  };

  return {
    queue: items,
    isUploading: isBusy,
    remove: (id: string) => queue.remove(id),
    retry,
    clear: () => queue.clear(),
    getRootProps: dropzone.getRootProps,
    getInputProps: () => dropzone.getInputProps({ accept: UPLOAD_MIME_TYPES.join(",") }),
    isDragActive: dropzone.isDragActive,
    openFilePicker: dropzone.open,
  };
}

/** Copying a file from a public URL into the library. */
export function useMediaUrlImport({ onUploaded }: Options = {}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: uploadMediaFromUrl,
    onSuccess: (media) => {
      toast.success("File added to the library");
      queryClient.invalidateQueries({ queryKey: ["media"] });
      queryClient.invalidateQueries({ queryKey: ["media-folders"] });
      onUploaded?.([media]);
    },
  });
  return {
    importUrl: (input: { url: string; filename?: string }) => mutation.mutateAsync(input).then(() => true, () => false),
    isImporting: mutation.isPending,
    error: mutation.error?.message,
  };
}
