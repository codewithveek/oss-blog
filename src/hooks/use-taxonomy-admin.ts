"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { toast } from "sonner";
import { TAXONOMY_KINDS, TAXONOMY_LABELS } from "@/src/lib/taxonomies/kinds";
import { deleteTaxonomyItem, listTaxonomy, saveTaxonomyItem } from "@/src/services/taxonomies";
import type { TaxonomyItem } from "@/src/types";
import { generateSlug } from "@/src/utils";

export type TaxonomyDraft = { id?: number; name: string; slug: string; slugEdited: boolean };

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Categories and tags screen: tab, filter, add/edit dialog and deletion. */
export function useTaxonomyAdmin() {
  const queryClient = useQueryClient();
  const [kind, setKind] = useQueryState("tab", parseAsStringLiteral(TAXONOMY_KINDS).withDefault("categories"));
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState<TaxonomyDraft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TaxonomyItem | null>(null);
  const labels = TAXONOMY_LABELS[kind];

  const { data = [], isPending, isError } = useQuery({
    queryKey: ["taxonomy-admin", kind],
    queryFn: () => listTaxonomy(kind),
  });

  const items = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return term
      ? data.filter((item) => item.name.toLowerCase().includes(term) || item.slug.includes(term))
      : data;
  }, [data, filter]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomy-admin", kind] });
    // Editor and public pickers use these lists too.
    queryClient.invalidateQueries({ queryKey: [kind] });
  };

  const save = useMutation({
    mutationFn: (value: TaxonomyDraft) => saveTaxonomyItem(kind, { id: value.id, name: value.name, slug: value.slug }),
    onSuccess: (_, value) => {
      toast.success(`${capitalize(labels.singular)} ${value.id ? "updated" : "added"}`);
      setDraft(null);
      refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (item: TaxonomyItem) => deleteTaxonomyItem(kind, item.id),
    onSuccess: () => {
      toast.success(`${capitalize(labels.singular)} deleted`);
      setPendingDelete(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    kind,
    setKind: (next: typeof kind) => {
      setKind(next);
      setFilter("");
    },
    labels,
    items,
    total: data.length,
    isLoading: isPending,
    isError,
    filter,
    setFilter,
    draft,
    startCreate: () => setDraft({ name: "", slug: "", slugEdited: false }),
    startEdit: (item: TaxonomyItem) => setDraft({ id: item.id, name: item.name, slug: item.slug, slugEdited: true }),
    /** The slug follows the name until it is edited by hand. */
    setDraftName: (name: string) =>
      setDraft((current) => current && { ...current, name, slug: current.slugEdited ? current.slug : generateSlug(name) }),
    setDraftSlug: (slug: string) => setDraft((current) => current && { ...current, slug, slugEdited: true }),
    closeDraft: () => {
      setDraft(null);
      save.reset();
    },
    submitDraft: () => draft && save.mutate(draft),
    isSaving: save.isPending,
    saveError: save.error?.message ?? null,
    pendingDelete,
    askToDelete: setPendingDelete,
    cancelDelete: () => setPendingDelete(null),
    confirmDelete: () => pendingDelete && remove.mutate(pendingDelete),
    isDeleting: remove.isPending,
  };
}
