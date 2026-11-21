import axios from "axios";
import { sanitizeAndEncodeHtml } from "@/src/utils";
import { getErrorMessage } from "./auth";

export interface PostComment {
  id: number;
  content: string;
  created_at: string;
  author?: { name?: string; avatar?: string };
}

export async function fetchComments(postId: string): Promise<PostComment[]> {
  const { data } = await axios.get<{ data: PostComment[] }>(
    `/api/posts/${postId}/comments`
  );
  return data.data ?? [];
}

/** Posts a comment. Returns "pending" when it waits for a moderator. */
export async function createComment(postId: string, content: string) {
  try {
    const { data } = await axios.post<{ data: { status: string } }>(`/api/posts/${postId}/comments`, {
      content: sanitizeAndEncodeHtml(content),
    });
    return data.data.status;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Your comment couldn't be posted. Try again."));
  }
}
