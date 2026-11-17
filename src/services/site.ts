import axios from "axios";
import type { PostSelect } from "@/src/types";
import { objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export async function sendContactMessage(input: { name: string; email: string; message: string }) {
  try {
    await axios.post("/api/contact", input);
  } catch (error) {
    throw new Error(getErrorMessage(error, "Your message couldn't be sent. Try again."));
  }
}

/** Confirms a newsletter subscription from the link in the email. */
export async function confirmNewsletterSubscription(token: string) {
  const { status } = await axios.get(
    `/api/newsletters/confirmation?token=${encodeURIComponent(token)}`,
    { validateStatus: () => true }
  );
  return status >= 200 && status < 300;
}

export type SearchSort = "relevant" | "recent" | "popular";

export async function searchPosts(params: {
  q: string;
  category?: string;
  sortBy?: SearchSort;
  page?: number;
  limit?: number;
}) {
  const { data } = await axios.get<{
    data: PostSelect[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }>(`/api/posts/search?${objectToQueryParams(params)}`);
  return data;
}
