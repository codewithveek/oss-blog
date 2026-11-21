import axios from "axios";
import type { PaginatedResponse } from "@/src/types";
import { objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export interface Subscriber {
  id: number;
  email: string;
  name: string | null;
  status: "subscribed" | "unsubscribed";
  verification_status: "verified" | "unverified";
  referrer: string | null;
  created_at: string;
}

export async function listSubscribers(params: { search: string; status: string; page: number }) {
  const { data } = await axios.get<PaginatedResponse<Subscriber>>(
    `/api/newsletters?${objectToQueryParams({ search: params.search || undefined, status: params.status, page: params.page, limit: 25 })}`
  );
  return data;
}

/** Emails a published post to every confirmed subscriber. */
export async function sendPostToSubscribers(postId: string, subject?: string) {
  try {
    const { data } = await axios.post<{ sent: number; failed: number; message: string }>("/api/newsletters/posts", {
      postId,
      subject: subject || undefined,
    });
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "The newsletter couldn't be sent."));
  }
}
