import axios from "axios";
import type { FilterParams, MediaResponse, PaginatedResponse } from "@/src/types";
import { objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export async function listMedia(filters: FilterParams) {
  const { data } = await axios.get<PaginatedResponse<MediaResponse>>(
    `/api/media?${objectToQueryParams({ ...filters, search: filters.search || undefined })}`
  );
  return data;
}

export async function listMediaFolders() {
  const { data } = await axios.get<{ data: string[] }>("/api/media/folders");
  return data.data ?? [];
}

type UploadSignature = { signature: string; timestamp: number; folder: string; cloudName: string; apiKey: string };

/**
 * Uploads a file straight from the browser to Cloudinary with a signature
 * from our server, then adds it to the library.
 */
export async function uploadMediaFile(file: File, options: { folder?: string; onProgress?: (percent: number) => void } = {}) {
  let signature: UploadSignature;
  try {
    ({ data: signature } = await axios.get<UploadSignature>(
      `/api/upload/signature?${objectToQueryParams({ folder: options.folder })}`
    ));
  } catch (error) {
    throw new Error(getErrorMessage(error, "Uploads aren't available right now."));
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("signature", signature.signature);
  form.append("folder", signature.folder);

  let uploaded: { public_id: string; resource_type: string };
  try {
    // A separate axios call without our baseURL: this goes to Cloudinary.
    ({ data: uploaded } = await axios.post(`https://api.cloudinary.com/v1_1/${signature.cloudName}/auto/upload`, form, {
      baseURL: "",
      withCredentials: false,
      onUploadProgress: (event) => {
        if (event.total) options.onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    }));
  } catch (error) {
    const message = axios.isAxiosError(error) ? error.response?.data?.error?.message : undefined;
    throw new Error(message || `${file.name} couldn't be uploaded.`);
  }

  try {
    const { data } = await axios.post<MediaResponse>("/api/upload", {
      public_id: uploaded.public_id,
      resource_type: uploaded.resource_type,
      original_filename: file.name.replace(/\.[^.]+$/, ""),
    });
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, `${file.name} was uploaded but couldn't be added to the library.`));
  }
}

export async function uploadMediaFromUrl(input: { url: string; filename?: string; folder?: string }) {
  try {
    const { data } = await axios.post<MediaResponse>("/api/upload/url", input);
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "That file couldn't be copied."));
  }
}

export async function updateMedia(id: number, changes: { name?: string; alt_text?: string; caption?: string }) {
  try {
    const { data } = await axios.patch<{ data: MediaResponse }>(`/api/media/${id}`, changes);
    return data.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "The changes couldn't be saved."));
  }
}

export async function getMediaCoverUses(id: number) {
  const { data } = await axios.get<{ coverUses: number }>(`/api/media/${id}`);
  return data.coverUses;
}

export async function deleteMedia(id: number) {
  try {
    await axios.delete(`/api/media/${id}`);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The file couldn't be removed."));
  }
}
