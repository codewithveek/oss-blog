"use client";
import { RefreshCwIcon, SearchIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { MEDIA_SORT_OPTIONS, MEDIA_TYPE_OPTIONS, type MediaLibraryState, type MediaSort } from "@/src/hooks/use-media-library";
import { cn } from "@/src/lib/utils";
import type { MediaType } from "@/src/types";

// Base UI's Select needs a non-empty value for the "all" choice.
const ALL = "all";
const typeLabel = (value: string) => MEDIA_TYPE_OPTIONS.find((option) => (option.value || ALL) === value)?.label;

export function MediaToolbar({ library, className }: { library: MediaLibraryState; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-center", className)}>
      <div className="relative w-full lg:max-w-xs">
        <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
        <Input
          type="search"
          aria-label="Search files"
          placeholder="Search by name"
          value={library.search}
          onChange={(event) => library.setSearch(event.target.value)}
          className="pl-10"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
        <Select value={library.type || ALL} onValueChange={(value) => library.setType(value === ALL ? "" : (value as MediaType))}>
          <SelectTrigger aria-label="File type" className="min-w-32">
            <SelectValue>{(value: string) => typeLabel(value)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {MEDIA_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value || ALL} value={option.value || ALL}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {library.folders.length > 1 && (
          <Select value={library.folder || ALL} onValueChange={(value) => library.setFolder(value === ALL ? "" : String(value))}>
            <SelectTrigger aria-label="Folder" className="min-w-32">
              <SelectValue>{(value: string) => (value === ALL ? "All folders" : value)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All folders</SelectItem>
              {library.folders.map((folder) => (
                <SelectItem key={folder} value={folder}>
                  {folder}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select value={library.sort} onValueChange={(value) => library.setSort(value as MediaSort)}>
          <SelectTrigger aria-label="Sort" className="min-w-36">
            <SelectValue>{(value: MediaSort) => MEDIA_SORT_OPTIONS[value]?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(MEDIA_SORT_OPTIONS) as MediaSort[]).map((sort) => (
              <SelectItem key={sort} value={sort}>
                {MEDIA_SORT_OPTIONS[sort].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="icon"
          aria-label="Refresh"
          onClick={library.refresh}
          disabled={library.isFetching}
        >
          <RefreshCwIcon className={cn(library.isFetching && "animate-spin")} />
        </Button>
      </div>
    </div>
  );
}
