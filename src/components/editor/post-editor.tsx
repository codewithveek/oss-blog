"use client";
import { useState } from "react";
import { EditorContent } from "@tiptap/react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/src/components/ui/sheet";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useMediaQuery } from "@/src/hooks/use-media-query";
import {
  usePostContentEditor,
  usePostEditorSession,
  usePostPublishing,
  type EditablePost,
  type PostEditorAccess,
} from "@/src/hooks/use-post-editor";
import { cn } from "@/src/lib/utils";
import { EditorBubbleMenu } from "./editor-bubble-menu";
import { EditorDialogs } from "./editor-dialogs";
import { EditorHeader } from "./editor-header";
import { EditorToolbar } from "./editor-toolbar";
import { PostSettings } from "./settings/post-settings";
import { TitleField } from "./title-field";

/** The post editor: header, formatting bar, writing area and settings panel. */
export function PostEditor({ post, access }: { post: EditablePost; access: PostEditorAccess }) {
  const { ready } = usePostEditorSession(post);
  // The editor reads the post from the store, so it starts once the store has it.
  return ready ? <EditorWorkspace access={access} /> : <EditorSkeleton />;
}

function EditorWorkspace({ access }: { access: PostEditorAccess }) {
  const editor = usePostContentEditor();
  const publishing = usePostPublishing(access);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [panelOpen, setPanelOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const settingsOpen = isDesktop ? panelOpen : sheetOpen;

  return (
    // Fills the dashboard's content area; only the writing area and the panel scroll.
    <div className="flex h-[calc(100dvh-4rem)] flex-col bg-background lg:h-dvh">
      <EditorHeader
        publishing={publishing}
        settingsOpen={settingsOpen}
        onToggleSettings={() => (isDesktop ? setPanelOpen(!panelOpen) : setSheetOpen(true))}
      />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="shrink-0 border-b bg-background">{editor && <EditorToolbar editor={editor} />}</div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[44rem] px-5 pt-10 pb-40 sm:px-8 sm:pt-14">
              <TitleField editor={editor} />
              <div className="mt-6">
                {editor ? <EditorContent editor={editor} /> : <Skeleton className="h-64 w-full" />}
              </div>
            </div>
          </div>
        </div>

        {isDesktop && (
          <aside
            aria-label="Post settings"
            className={cn("w-[22rem] shrink-0 overflow-y-auto border-l bg-background", !panelOpen && "hidden")}
          >
            <PostSettings editor={editor} publishing={publishing} />
          </aside>
        )}
      </div>

      {!isDesktop && (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-sm">
            <SheetHeader className="border-b px-5 py-4">
              <SheetTitle>Post settings</SheetTitle>
              <SheetDescription className="sr-only">Publishing, URL, cover, category and tags</SheetDescription>
            </SheetHeader>
            <PostSettings editor={editor} publishing={publishing} />
          </SheetContent>
        </Sheet>
      )}

      {editor && <EditorBubbleMenu editor={editor} />}
      <EditorDialogs />
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="mx-auto max-w-[44rem] space-y-6 px-5 pt-24" aria-busy aria-label="Loading the editor">
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}
