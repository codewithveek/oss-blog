"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addPostTags,
  createTaxonomyTerm,
  getPostTags,
  removePostTags,
  searchTags,
  type PostTag,
} from "@/src/services/post-editor";
import { listTaxonomy } from "@/src/services/taxonomies";
import { useEditorPostManagerStore } from "@/src/state/editor-post-manager";
import type { MediaResponse, PostInsert } from "@/src/types";
import { decodeAndSanitizeHtml, generatePostUrl, sanitizeAndEncodeHtml } from "@/src/utils";
import { useCan } from "./use-can";
import { useDebouncedValue } from "./use-debounced-value";

const store = useEditorPostManagerStore;

/** One post field, read from and written to the editor store (autosaved). */
export function usePostField<K extends keyof PostInsert & keyof NonNullable<ReturnType<typeof store.getState>["activePost"]>>(
  key: K
) {
  const value = store((state) => state.activePost?.[key]);
  const set = (next: PostInsert[K]) => store.getState().updateField(key, next);
  return [value, set] as const;
}

/** The categories list; the same cache as the taxonomy admin screen. */
function useCategoryList() {
  return useQuery({
    queryKey: ["taxonomy-admin", "categories"],
    queryFn: () => listTaxonomy("categories"),
    staleTime: 60_000,
  });
}

/** Address of the post on the site, for previews and "view post" links. */
export function usePostUrl() {
  const post = store((state) => state.activePost);
  const { data: categories = [] } = useCategoryList();
  if (!post) return null;
  const category = categories.find((item) => item.id === post.category_id);
  return generatePostUrl({
    ...post,
    category: { slug: category?.slug || "uncategorized" },
  } as Parameters<typeof generatePostUrl>[0]);
}

/** Category picker: choose, clear or create one (with permission). */
export function usePostCategory() {
  const queryClient = useQueryClient();
  const { can } = useCan();
  const [categoryId, setCategoryId] = usePostField("category_id");
  const { data: categories = [], isPending, isError } = useCategoryList();

  const create = useMutation({
    mutationFn: (name: string) => createTaxonomyTerm("categories", name),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["taxonomy-admin", "categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setCategoryId(created.id);
      toast.success(`Category “${created.name}” added`);
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    categoryId: categoryId ?? null,
    categories,
    isPending,
    isError,
    select: (id: number | null) => setCategoryId(id),
    canCreate: can("categories:create"),
    create: (name: string) => create.mutateAsync(name).then(() => true, () => false),
    isCreating: create.isPending,
  };
}

/** Tags on the post: search, add, remove, and create new ones (with permission). */
export function usePostTags() {
  const queryClient = useQueryClient();
  const { can } = useCan();
  const postId = store((state) => state.activePost?.post_id ?? "");
  const [input, setInput] = useState("");
  const query = useDebouncedValue(input.trim(), 250);
  const tagsKey = ["post-tags", postId];

  const { data: tags = [], isPending } = useQuery({
    queryKey: tagsKey,
    queryFn: () => getPostTags(postId),
    enabled: !!postId,
  });

  const { data: matches = [], isFetching: isSearching } = useQuery({
    queryKey: ["tag-search", query],
    queryFn: () => searchTags(query),
    enabled: query.length > 0,
    staleTime: 30_000,
  });

  const setTags = (update: (current: PostTag[]) => PostTag[]) =>
    queryClient.setQueryData<PostTag[]>(tagsKey, (current = []) => update(current));

  const add = useMutation({
    mutationFn: async (tag: PostTag) => {
      await addPostTags(postId, [tag.id]);
      return tag;
    },
    onMutate: (tag) => {
      setTags((current) => (current.some((item) => item.id === tag.id) ? current : [...current, tag]));
      setInput("");
    },
    onError: (error, tag) => {
      setTags((current) => current.filter((item) => item.id !== tag.id));
      toast.error(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tagsKey }),
  });

  const remove = useMutation({
    mutationFn: (tag: PostTag) => removePostTags(postId, [tag.id]),
    onMutate: (tag) => setTags((current) => current.filter((item) => item.id !== tag.id)),
    onError: (error, tag) => {
      setTags((current) => [...current, tag]);
      toast.error(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tagsKey }),
  });

  const create = useMutation({
    // Reuse a tag that already exists under this name instead of failing on it.
    mutationFn: async (name: string) => {
      const existing = (await searchTags(name)).find((tag) => tag.name.toLowerCase() === name.toLowerCase());
      return existing ?? createTaxonomyTerm("tags", name);
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["taxonomy-admin", "tags"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      add.mutate({ id: created.id, name: created.name, slug: created.slug });
    },
    onError: (error) => toast.error(error.message),
  });

  const attached = new Set(tags.map((tag) => tag.id));
  const suggestions = query ? matches.filter((tag) => !attached.has(tag.id)) : [];
  const exactMatch = [...tags, ...matches].some((tag) => tag.name.toLowerCase() === query.toLowerCase());
  const searchSettled = !isSearching && input.trim() === query;

  return {
    tags,
    isPending,
    input,
    setInput,
    query,
    suggestions,
    isSearching: isSearching || input.trim() !== query,
    add: (tag: PostTag) => add.mutate(tag),
    remove: (tag: PostTag) => remove.mutate(tag),
    // Only offer to create once the search has answered, so an existing tag is never re-created.
    canCreate: can("tags:create") && query.length > 0 && searchSettled && !exactMatch,
    create: () => create.mutate(query),
    isCreating: create.isPending,
  };
}

/**
 * Cover image. The preview updates at once from the picked file; the post
 * stores only its id.
 */
export function useFeaturedImage() {
  const saved = store((state) => state.activePost?.featured_image ?? null);
  const featuredImageId = store((state) => state.activePost?.featured_image_id ?? null);
  const [picked, setPicked] = useState<{ id: number; url: string; alt: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const image =
    featuredImageId == null
      ? null
      : picked?.id === featuredImageId
        ? picked
        : saved?.url
          ? { id: featuredImageId, url: saved.url, alt: saved.alt_text || "" }
          : null;

  return {
    image,
    pickerOpen,
    openPicker: () => setPickerOpen(true),
    closePicker: () => setPickerOpen(false),
    choose: (media: MediaResponse) => {
      setPicked({ id: media.id, url: media.url, alt: media.alt_text || media.name || "" });
      store.getState().updateField("featured_image_id", media.id);
    },
    remove: () => store.getState().updateField("featured_image_id", null),
  };
}

export const SUMMARY_MAX_LENGTH = 300;

/** Summary text. Stored entity-encoded like the body; edited as plain text. */
export function usePostSummary() {
  const stored = store((state) => state.activePost?.summary ?? "");
  return {
    summary: decodeAndSanitizeHtml(stored),
    setSummary: (value: string) =>
      store.getState().updateField("summary", sanitizeAndEncodeHtml(value.slice(0, SUMMARY_MAX_LENGTH))),
  };
}
