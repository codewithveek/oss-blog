import axios from "axios";
import { objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export type ModerationStatus = "pending" | "approved" | "disapproved" | "all";

export interface ModerationComment {
  id: number;
  content: string | null;
  status: "approved" | "pending" | "disapproved" | "deleted";
  created_at: string;
  author?: { name?: string; avatar?: string | null; username?: string | null; email?: string } | null;
  post?: { title?: string | null; slug: string; post_id: string } | null;
}

export async function listModerationComments(params: { status: ModerationStatus; q: string; page: number }) {
  const { data } = await axios.get<{
    data: ModerationComment[];
    counts: Partial<Record<ModerationComment["status"], number>>;
    meta: { total: number; totalPages: number };
  }>(`/api/comments?${objectToQueryParams({ status: params.status, q: params.q || undefined, page: params.page, limit: 20 })}`);
  return data;
}

export async function setModerationStatus(id: number, status: "approved" | "disapproved") {
  try {
    await axios.patch(`/api/comments/${id}`, { status });
  } catch (error) {
    throw new Error(getErrorMessage(error, "The comment couldn't be updated."));
  }
}

export async function deleteModerationComment(id: number) {
  try {
    await axios.delete(`/api/comments/${id}`);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The comment couldn't be deleted."));
  }
}
