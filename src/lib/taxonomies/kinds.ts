export const TAXONOMY_KINDS = ["categories", "tags"] as const;
export type TaxonomyKind = (typeof TAXONOMY_KINDS)[number];

export const TAXONOMY_LABELS: Record<TaxonomyKind, { singular: string; plural: string }> = {
  categories: { singular: "category", plural: "categories" },
  tags: { singular: "tag", plural: "tags" },
};
