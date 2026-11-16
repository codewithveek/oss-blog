import axios from "axios";
import { sanitizeAndEncodeHtml } from "@/src/utils";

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

export async function createComment(postId: string, content: string) {
  await axios.post(`/api/posts/${postId}/comments`, {
    content: sanitizeAndEncodeHtml(content),
  });
}
