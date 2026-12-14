import axios from "axios";
import type { TaxonomyItem } from "@/src/types";
import { generateSlug, objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export type PostTag = { id: number; name: string; slug: string };

const postPath = (postId: string) => `/api/posts/${encodeURIComponent(postId)}`;

/** Tags attached to a post. */
export async function getPostTags(postId: string) {
  const { data } = await axios.get<{ data: PostTag[] }>(`${postPath(postId)}/tags`);
  return data.data ?? [];
}

export async function addPostTags(postId: string, tagIds: number[]) {
  try {
    await axios.post(`${postPath(postId)}/tags`, { tagIds });
  } catch (error) {
    throw new Error(getErrorMessage(error, "The tag couldn't be added."));
  }
}

export async function removePostTags(postId: string, tagIds: number[]) {
  try {
    await axios.patch(`${postPath(postId)}/tags`, { tagIds });
  } catch (error) {
    throw new Error(getErrorMessage(error, "The tag couldn't be removed."));
  }
}

/** Tags whose name contains the text. */
export async function searchTags(query: string) {
  const { data } = await axios.get<{ data?: PostTag[] }>(
    `/api/tags/search?${objectToQueryParams({ q: query })}`
  );
  return data.data ?? [];
}

/** Creates a category or tag from a name and returns it. */
export async function createTaxonomyTerm(kind: "categories" | "tags", name: string) {
  const clean = name.trim();
  try {
    const { data } = await axios.post<{ data: TaxonomyItem }>(`/api/taxonomies/${kind}`, {
      name: clean,
      slug: generateSlug(clean),
    });
    return data.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "It couldn't be created."));
  }
}
