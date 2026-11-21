"use client";
import { ImagesIcon } from "lucide-react";
import { Pagination } from "@/src/components/pagination";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import type { MediaLibraryState } from "@/src/hooks/use-media-library";
import { cn } from "@/src/lib/utils";
import { MediaDetails } from "./media-details";
import { MediaTile } from "./media-tile";
import { MediaToolbar } from "./media-toolbar";

/**
 * Grid of library files with filters and paging. In picker mode clicking a
 * file selects it; otherwise it opens the details panel.
 */
export function MediaLibrary({
  library,
  onUploadClick,
  className,
}: {
  library: MediaLibraryState;
  onUploadClick?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("space-y-5", className)}>
      <MediaToolbar library={library} />

      {library.isLoading ? (
        <Grid>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="overflow-hidden rounded-xl border">
              <Skeleton className="aspect-4/3 rounded-none" />
              <div className="space-y-1.5 p-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </Grid>
      ) : library.items.length ? (
        <Grid className={cn(library.isFetching && "opacity-70 transition-opacity")}>
          {library.items.map((item) => (
            <MediaTile
              key={item.id}
              media={item}
              selectable={library.selectable}
              selected={library.isSelected(item)}
              onClick={() => (library.selectable ? library.toggleSelected(item) : library.openDetails(item))}
            />
          ))}
        </Grid>
      ) : (
        <EmptyState library={library} onUploadClick={onUploadClick} />
      )}

      <Pagination
        currentPage={library.page}
        totalPages={library.totalPages}
        onPageChange={library.setPage}
        isLoading={library.isFetching}
      />

      {!library.selectable && <MediaDetails library={library} />}
    </div>
  );
}

function Grid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5", className)}>
      {children}
    </div>
  );
}

function EmptyState({ library, onUploadClick }: { library: MediaLibraryState; onUploadClick?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl border bg-background shadow-xs">
        <ImagesIcon aria-hidden className="size-5 text-muted-foreground" />
      </span>
      <p className="mt-4 font-semibold text-foreground">
        {library.isError ? "Files couldn't be loaded" : library.hasFilters ? "No files match" : "No files yet"}
      </p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {library.isError
          ? "Check your connection and try again."
          : library.hasFilters
            ? "Try another search, type or folder."
            : "Upload images, video or documents to use them in articles."}
      </p>
      <div className="mt-5">
        {library.isError ? (
          <Button variant="outline" onClick={library.refresh}>Try again</Button>
        ) : library.hasFilters ? (
          <Button variant="outline" onClick={library.clearFilters}>Clear filters</Button>
        ) : (
          onUploadClick && <Button onClick={onUploadClick}>Upload files</Button>
        )}
      </div>
    </div>
  );
}
