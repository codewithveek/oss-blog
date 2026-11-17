import axios from "axios";
import type { PaginatedResponse, TaxonomyItem } from "@/src/types";
import type { TaxonomyKind } from "@/src/lib/taxonomies/kinds";
import { getErrorMessage } from "./auth";

/** Every category or tag with its post count (lists are small; capped at 100). */
export async function listTaxonomy(kind: TaxonomyKind) {
  const { data } = await axios.get<PaginatedResponse<TaxonomyItem>>(
    `/api/taxonomies/${kind}?limit=100&sortBy=name&sortOrder=asc&fresh=1`
  );
  return data.data ?? [];
}

export async function saveTaxonomyItem(kind: TaxonomyKind, item: { id?: number; name: string; slug: string }) {
  try {
    if (item.id) await axios.put(`/api/taxonomies/${kind}/${item.id}`, item);
    else await axios.post(`/api/taxonomies/${kind}`, item);
  } catch (error) {
    throw new Error(getErrorMessage(error, "It couldn't be saved."));
  }
}

export async function deleteTaxonomyItem(kind: TaxonomyKind, id: number) {
  try {
    await axios.delete(`/api/taxonomies/${kind}/${id}`);
  } catch (error) {
    throw new Error(getErrorMessage(error, "It couldn't be deleted."));
  }
}
