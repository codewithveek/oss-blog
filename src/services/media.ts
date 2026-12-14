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

/**
 * Adds a file the browser just uploaded to storage to the library. The
 * upload itself goes through FluxMedia (see useMediaUpload).
 */
export async function addUploadToLibrary(input: { storageKey: string; name?: string; width?: number; height?: number }) {
  try {
    const { data } = await axios.post<MediaResponse>("/api/upload", input);
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Uploaded, but couldn't be added to the library."));
  }
}

export async function uploadMediaFromUrl(input: { url: string; filename?: string }) {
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

export type MediaUsage = { coverUses: number; contentUses: number; inStorage: boolean };

export async function getMediaUsage(id: number) {
  const { data } = await axios.get<MediaUsage>(`/api/media/${id}`);
  return data;
}

export async function deleteMedia(id: number) {
  try {
    const { data } = await axios.delete<{ fileDeleted: boolean }>(`/api/media/${id}`);
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "The file couldn't be removed."));
  }
}
