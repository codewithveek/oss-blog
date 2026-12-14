"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  deleteMedia,
  getMediaUsage,
  listMedia,
  listMediaFolders,
  updateMedia,
} from "@/src/services/media";
import type { FilterParams, MediaResponse, MediaType } from "@/src/types";

export const MEDIA_SORT_OPTIONS = {
  newest: { label: "Newest first", sortBy: "created_at", sortOrder: "desc" },
  oldest: { label: "Oldest first", sortBy: "created_at", sortOrder: "asc" },
  "name-asc": { label: "Name A–Z", sortBy: "name", sortOrder: "asc" },
  "name-desc": { label: "Name Z–A", sortBy: "name", sortOrder: "desc" },
  largest: { label: "Largest first", sortBy: "size", sortOrder: "desc" },
  smallest: { label: "Smallest first", sortBy: "size", sortOrder: "asc" },
} as const satisfies Record<string, { label: string; sortBy: FilterParams["sortBy"]; sortOrder: FilterParams["sortOrder"] }>;
export type MediaSort = keyof typeof MEDIA_SORT_OPTIONS;

export const MEDIA_TYPE_OPTIONS: { value: MediaType | ""; label: string }[] = [
  { value: "", label: "All types" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "audio", label: "Audio" },
  { value: "pdf", label: "PDFs" },
  { value: "doc", label: "Documents" },
];

const PAGE_SIZE = 18;

type Options = {
  /** Picker mode: choosing files to hand back instead of managing them. */
  selectable?: boolean;
  multiple?: boolean;
  maxSelection?: number;
  defaultFilters?: Partial<FilterParams>;
  onSelect?: (media: MediaResponse | MediaResponse[]) => void;
};

/** Browsing, filtering, selecting, editing and removing library files. */
export function useMediaLibrary({ selectable = false, multiple = false, maxSelection, defaultFilters = {}, onSelect }: Options = {}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState<MediaType | "">(defaultFilters.type ?? "");
  const [folder, setFolder] = useState(defaultFilters.folder ?? "");
  const [sort, setSort] = useState<MediaSort>("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<MediaResponse[]>([]);
  const [detailsId, setDetailsId] = useState<number | null>(null);

  useEffect(() => {
    const value = search.trim();
    if (value === query) return;
    const timer = setTimeout(() => {
      setQuery(value);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, query]);

  const filters: FilterParams = {
    page,
    limit: PAGE_SIZE,
    search: query || undefined,
    type: type || undefined,
    folder: folder || undefined,
    sortBy: MEDIA_SORT_OPTIONS[sort].sortBy,
    sortOrder: MEDIA_SORT_OPTIONS[sort].sortOrder,
  };

  const media = useQuery({
    queryKey: ["media", filters],
    queryFn: () => listMedia(filters),
    placeholderData: keepPreviousData,
  });
  const folders = useQuery({ queryKey: ["media-folders"], queryFn: listMediaFolders, staleTime: 5 * 60_000 });

  const items = media.data?.data ?? [];
  const details = items.find((item) => item.id === detailsId) ?? null;

  const usage = useQuery({
    queryKey: ["media-usage", detailsId],
    queryFn: () => getMediaUsage(detailsId!),
    enabled: detailsId !== null,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["media"] });
    queryClient.invalidateQueries({ queryKey: ["media-folders"] });
  };

  const update = useMutation({
    mutationFn: ({ id, changes }: { id: number; changes: Parameters<typeof updateMedia>[1] }) => updateMedia(id, changes),
    onSuccess: () => {
      toast.success("Changes saved");
      queryClient.invalidateQueries({ queryKey: ["media"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: deleteMedia,
    onSuccess: (result, id) => {
      toast.success(
        result.fileDeleted
          ? "Removed and deleted from storage"
          : "Removed from the library",
        result.fileDeleted ? undefined : { description: "The file stays online, so articles that show it keep working." }
      );
      setDetailsId(null);
      setSelected((prev) => prev.filter((item) => item.id !== id));
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const changeFilter = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  const limit = multiple ? maxSelection : 1;
  const toggleSelected = (item: MediaResponse) => {
    if (!multiple) {
      onSelect?.(item);
      return;
    }
    setSelected((prev) => {
      if (prev.some((m) => m.id === item.id)) return prev.filter((m) => m.id !== item.id);
      // At the limit, the oldest choice makes room for the new one.
      return limit && prev.length >= limit ? [...prev.slice(1), item] : [...prev, item];
    });
  };

  return {
    items,
    total: media.data?.meta.total ?? 0,
    totalPages: media.data?.meta.totalPages ?? 0,
    isLoading: media.isPending,
    isFetching: media.isFetching,
    isError: media.isError,
    folders: folders.data ?? [],
    refresh,

    search,
    setSearch,
    type,
    setType: changeFilter(setType),
    folder,
    setFolder: changeFilter(setFolder),
    sort,
    setSort: changeFilter(setSort),
    page,
    setPage,
    hasFilters: Boolean(query || type || folder),
    clearFilters: () => {
      setSearch("");
      setQuery("");
      setType("");
      setFolder("");
      setPage(1);
    },

    selectable,
    multiple,
    maxSelection: limit,
    selected,
    isSelected: (item: MediaResponse) => selected.some((m) => m.id === item.id),
    toggleSelected,
    clearSelection: () => setSelected([]),
    confirmSelection: () => {
      if (selected.length) onSelect?.(multiple ? selected : selected[0]);
    },

    details,
    openDetails: (item: MediaResponse) => setDetailsId(item.id),
    closeDetails: () => setDetailsId(null),
    usage: usage.data,
    saveDetails: (changes: Parameters<typeof updateMedia>[1]) =>
      details && update.mutate({ id: details.id, changes }),
    isSaving: update.isPending,
    removeDetails: () => details && remove.mutate(details.id),
    isRemoving: remove.isPending,
  };
}

export type MediaLibraryState = ReturnType<typeof useMediaLibrary>;
