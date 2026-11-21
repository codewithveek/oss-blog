"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadMediaFile, uploadMediaFromUrl } from "@/src/services/media";
import type { MediaResponse } from "@/src/types";
import { formatBytes } from "@/src/utils";

export const ACCEPTED_MEDIA = {
  "image/*": [],
  "video/*": [],
  "audio/*": [],
  "application/pdf": [],
  "application/msword": [],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [],
};
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type QueuedFile = {
  id: string;
  file: File;
  preview?: string;
  progress: number;
  status: "waiting" | "uploading" | "done" | "failed";
  error?: string;
};

type Options = { folder?: string; onUploaded?: (media: MediaResponse[]) => void };

/** Drop-zone queue that uploads files one by one with progress. */
export function useMediaUpload({ folder, onUploaded }: Options = {}) {
  const queryClient = useQueryClient();
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const previews = useRef(new Set<string>());

  // Free the object URLs made for thumbnails.
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const patch = (id: string, changes: Partial<QueuedFile>) =>
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => {
    rejected.forEach(({ file, errors }) =>
      toast.error(
        errors[0]?.code === "file-too-large"
          ? `${file.name} is larger than ${formatBytes(MAX_UPLOAD_BYTES)}.`
          : `${file.name} isn't a supported file type.`
      )
    );
    setQueue((prev) => [
      ...prev,
      ...accepted.map((file) => {
        const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
        if (preview) previews.current.add(preview);
        return { id: crypto.randomUUID(), file, preview, progress: 0, status: "waiting" as const };
      }),
    ]);
  }, []);

  const dropzone = useDropzone({ onDrop, maxSize: MAX_UPLOAD_BYTES, accept: ACCEPTED_MEDIA, disabled: isUploading });

  const remove = (id: string) =>
    setQueue((prev) => {
      const item = prev.find((entry) => entry.id === id);
      if (item?.preview) {
        URL.revokeObjectURL(item.preview);
        previews.current.delete(item.preview);
      }
      return prev.filter((entry) => entry.id !== id);
    });

  const uploadAll = async () => {
    const pending = queue.filter((item) => item.status === "waiting" || item.status === "failed");
    if (!pending.length) return;
    setIsUploading(true);
    const uploaded: MediaResponse[] = [];
    for (const item of pending) {
      patch(item.id, { status: "uploading", progress: 0, error: undefined });
      try {
        uploaded.push(
          await uploadMediaFile(item.file, { folder, onProgress: (progress) => patch(item.id, { progress }) })
        );
        patch(item.id, { status: "done", progress: 100 });
      } catch (error) {
        patch(item.id, { status: "failed", error: (error as Error).message });
      }
    }
    setIsUploading(false);
    if (uploaded.length) {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      queryClient.invalidateQueries({ queryKey: ["media-folders"] });
      toast.success(uploaded.length === 1 ? "1 file uploaded" : `${uploaded.length} files uploaded`);
      onUploaded?.(uploaded);
      // Done items leave the queue; failed ones stay so they can be retried.
      setQueue((prev) => prev.filter((item) => item.status !== "done"));
    }
    if (uploaded.length < pending.length) toast.error("Some files couldn't be uploaded.");
  };

  return {
    queue,
    isUploading,
    pendingCount: queue.filter((item) => item.status !== "done").length,
    remove,
    uploadAll,
    clear: () => {
      queue.forEach((item) => item.preview && URL.revokeObjectURL(item.preview));
      setQueue([]);
    },
    getRootProps: dropzone.getRootProps,
    getInputProps: dropzone.getInputProps,
    isDragActive: dropzone.isDragActive,
    openFilePicker: dropzone.open,
  };
}

/** Copying a file from a public URL into the library. */
export function useMediaUrlImport({ folder, onUploaded }: Options = {}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: { url: string; filename?: string }) => uploadMediaFromUrl({ ...input, folder }),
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
