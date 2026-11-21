"use client";
import { useState } from "react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useCan } from "@/src/hooks/use-can";
import { useMediaLibrary } from "@/src/hooks/use-media-library";
import type { FilterParams, MediaResponse } from "@/src/types";
import { MediaLibrary } from "./media-library";
import { MediaUploader, MediaUrlImport } from "./media-uploader";

export type MediaPickerProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (media: MediaResponse | MediaResponse[]) => void;
  multiple?: boolean;
  maxSelection?: number;
  defaultFilters?: Partial<FilterParams>;
  title?: string;
};

/** Dialog for choosing files from the library, or uploading new ones to use. */
export function MediaPicker({ open, onClose, title = "Choose media", ...props }: MediaPickerProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[min(90dvh,860px)] flex-col gap-0 p-0 sm:max-w-5xl">
        <DialogHeader className="border-b px-5 pt-5 pb-4">
          <DialogTitle className="text-lg">{title}</DialogTitle>
          <DialogDescription>
            {props.multiple ? "Pick one or more files." : "Pick a file, or upload a new one."}
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts fresh. */}
        {open && <PickerBody onClose={onClose} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({ onClose, onSelect, multiple = false, maxSelection, defaultFilters }: Omit<MediaPickerProps, "open" | "title">) {
  const { can } = useCan();
  const [tab, setTab] = useState("library");
  const choose = (media: MediaResponse | MediaResponse[]) => {
    onSelect(media);
    onClose();
  };
  const library = useMediaLibrary({ selectable: true, multiple, maxSelection, defaultFilters, onSelect: choose });

  const onUploaded = (media: MediaResponse[]) => {
    // A single upload in single-pick mode is almost always the file wanted.
    if (!multiple && media.length === 1) choose(media[0]);
    else setTab("library");
  };

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(String(value))} className="min-h-0 flex-1 gap-0">
      <TabsList variant="line" className="w-full justify-start gap-2 border-b px-5">
        <TabsTrigger value="library" className="flex-none px-3">Library</TabsTrigger>
        {can("media:upload") && (
          <>
            <TabsTrigger value="upload" className="flex-none px-3">Upload</TabsTrigger>
            <TabsTrigger value="url" className="flex-none px-3">From a link</TabsTrigger>
          </>
        )}
      </TabsList>
      <TabsContent value="library" className="min-h-0 overflow-y-auto p-5">
        <MediaLibrary library={library} onUploadClick={can("media:upload") ? () => setTab("upload") : undefined} />
      </TabsContent>
      <TabsContent value="upload" className="min-h-0 overflow-y-auto p-5">
        <MediaUploader folder={defaultFilters?.folder} onUploaded={onUploaded} />
      </TabsContent>
      <TabsContent value="url" className="min-h-0 overflow-y-auto p-5">
        <div className="mx-auto max-w-lg">
          <MediaUrlImport folder={defaultFilters?.folder} onUploaded={onUploaded} />
        </div>
      </TabsContent>

      {multiple && tab === "library" && (
        <div className="flex items-center gap-3 border-t px-5 py-4">
          <p className="text-sm text-muted-foreground">
            {library.selected.length
              ? `${library.selected.length} selected${library.maxSelection ? ` of ${library.maxSelection}` : ""}`
              : "Nothing selected"}
          </p>
          <div className="ml-auto flex gap-2">
            {library.selected.length > 0 && (
              <Button variant="ghost" onClick={library.clearSelection}>Clear</Button>
            )}
            <Button onClick={library.confirmSelection} disabled={!library.selected.length}>
              Use {library.selected.length === 1 ? "file" : "files"}
            </Button>
          </div>
        </div>
      )}
    </Tabs>
  );
}
