import axios from "axios";
import type { PaginatedResponse, PostSelect } from "@/src/types";
import { objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export type PostStatusFilter = "all" | "published" | "draft" | "deleted";
export type PostSort = "recent" | "published_at" | "popular";

/** Posts for the dashboard list, searched or filtered. */
export async function listDashboardPosts(params: {
  q: string;
  status: PostStatusFilter;
  sortBy: PostSort;
  page: number;
  limit: number;
}) {
  const query = {
    access: "dashboard",
    status: params.status,
    sortBy: params.sortBy,
    sortOrder: "desc",
    page: params.page,
    limit: params.limit,
  };
  const url = params.q
    ? `/api/posts/search?${objectToQueryParams({ ...query, q: params.q, sortBy: params.sortBy === "published_at" ? "recent" : params.sortBy })}`
    : `/api/posts?${objectToQueryParams(query)}`;
  const { data } = await axios.get<PaginatedResponse<PostSelect>>(url);
  return data;
}

/** Moves a post to the bin (status "deleted"); it disappears from the site. */
export async function deletePost(postId: string) {
  try {
    await axios.delete(`/api/posts/${encodeURIComponent(postId)}`);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The post couldn't be deleted."));
  }
}

/** Brings a deleted post back as a draft. */
export async function restorePost(postId: string) {
  try {
    await axios.put(`/api/posts/${encodeURIComponent(postId)}`, { status: "draft" });
  } catch (error) {
    throw new Error(getErrorMessage(error, "The post couldn't be restored."));
  }
}
