"use client";
import { useState } from "react";
import { UploadIcon } from "lucide-react";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { MediaLibrary } from "@/src/components/dashboard/media/media-library";
import { MediaUploader, MediaUrlImport } from "@/src/components/dashboard/media/media-uploader";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { useCan } from "@/src/hooks/use-can";
import { useMediaLibrary } from "@/src/hooks/use-media-library";

export default function DashboardMediaPage() {
  const library = useMediaLibrary();
  const { can } = useCan();
  const [uploading, setUploading] = useState(false);
  const canUpload = can("media:upload");

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Media"
        description={`Images, video and documents for your articles.${library.total ? ` ${library.total.toLocaleString()} ${library.total === 1 ? "file" : "files"}.` : ""}`}
        actions={
          canUpload && (
            <Button onClick={() => setUploading(true)}>
              <UploadIcon />
              Upload
            </Button>
          )
        }
      />

      <MediaLibrary library={library} onUploadClick={canUpload ? () => setUploading(true) : undefined} />

      <Dialog open={uploading} onOpenChange={setUploading}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Add files</DialogTitle>
            <DialogDescription>Upload from your device or copy a file from a link.</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="upload" className="gap-4">
            <TabsList variant="line" className="w-full justify-start gap-2 border-b">
              <TabsTrigger value="upload" className="flex-none px-3">Upload</TabsTrigger>
              <TabsTrigger value="url" className="flex-none px-3">From a link</TabsTrigger>
            </TabsList>
            <TabsContent value="upload">
              <MediaUploader onUploaded={() => setUploading(false)} />
            </TabsContent>
            <TabsContent value="url">
              <MediaUrlImport onUploaded={() => setUploading(false)} />
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
