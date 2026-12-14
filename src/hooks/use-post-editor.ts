"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, useEditorState, type Editor } from "@tiptap/react";
import { toast } from "sonner";
import { createEditorExtensions } from "@/src/lib/editor/extensions";
import { cleanSlug, slugFollowsTitle } from "@/src/lib/editor/slug";
import { deletePost } from "@/src/services/posts-admin";
import { useEditorPostManagerStore } from "@/src/state/editor-post-manager";
import { usePenstackEditorStore } from "@/src/state/penstack-editor";
import type { PostInsert, PostSelectForEditing } from "@/src/types";
import { decodeAndSanitizeHtml, generateSlug, sanitizeAndEncodeHtml } from "@/src/utils";

export type EditablePost = NonNullable<PostSelectForEditing>;
export type PostEditorAccess = { canPublish: boolean; canDelete: boolean };

const store = useEditorPostManagerStore;

/**
 * Loads the post into the editor store (in an effect, not during render)
 * and keeps unsaved work safe: it saves when the editor closes and asks
 * before the tab is closed with changes still pending.
 */
export function usePostEditorSession(post: EditablePost) {
  const ready = store((state) => state.activePost?.post_id === post.post_id);

  useEffect(() => {
    store.getState().setPost(post);
    return () => {
      flushEditorContent();
      void store.getState().savePost();
    };
    // A different post starts a new session; a refreshed copy of the same post must not wipe edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.post_id]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      const { isDirty, isSaving } = store.getState();
      if (isDirty || isSaving) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  return { ready };
}

// Typing updates the store a moment after it pauses; actions that save
// right away (publish, save) flush first so nothing typed is left out.
const CONTENT_SYNC_DELAY = 250;
let pendingContentSync: ReturnType<typeof setTimeout> | null = null;

function writeContent(editor: Editor) {
  store.getState().updateField("content", sanitizeAndEncodeHtml(editor.getHTML()));
}

/** Copies any content still waiting to sync into the store. */
export function flushEditorContent() {
  if (!pendingContentSync) return;
  clearTimeout(pendingContentSync);
  pendingContentSync = null;
  const editor = usePenstackEditorStore.getState().editor;
  if (editor && !editor.isDestroyed) writeContent(editor);
}

/** The TipTap editor for the post body, loaded with the saved content. */
export function usePostContentEditor() {
  const setEditor = usePenstackEditorStore((state) => state.setEditor);
  const [extensions] = useState(createEditorExtensions);
  const [content] = useState(() => decodeAndSanitizeHtml(store.getState().activePost?.content || ""));

  return useEditor({
    extensions,
    content,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        class: "prose-article penstack-editor",
        "aria-label": "Post content",
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onCreate: ({ editor }) => setEditor(editor),
    onUpdate: ({ editor }) => {
      if (pendingContentSync) clearTimeout(pendingContentSync);
      pendingContentSync = setTimeout(() => {
        pendingContentSync = null;
        writeContent(editor);
      }, CONTENT_SYNC_DELAY);
    },
    onDestroy: () => {
      flushEditorContent();
      setEditor(null);
    },
  });
}

/** Post title; the URL follows it until the post is published or the URL is set by hand. */
export function usePostTitle() {
  const title = store((state) => state.activePost?.title ?? "");
  const setTitle = useCallback((value: string) => {
    const { activePost, updateField } = store.getState();
    if (!activePost) return;
    updateField("title", value, true, slugFollowsTitle(activePost) && !!generateSlug(value));
  }, []);
  return { title, setTitle };
}

/** The post's URL slug, edited by hand. */
export function usePostSlug() {
  const slug = store((state) => state.activePost?.slug ?? "");
  const isPublished = store((state) => state.activePost?.status === "published");
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return {
    slug,
    isPublished,
    isEditing: draft !== null,
    draft: draft ?? slug,
    setDraft: (value: string) => {
      setDraft(value);
      setError(null);
    },
    startEditing: () => setDraft(slug),
    cancel: () => {
      setDraft(null);
      setError(null);
    },
    error,
    save: () => {
      const clean = cleanSlug(draft ?? "");
      if (!clean) {
        setError("Use at least one letter or number.");
        return;
      }
      store.getState().updateField("slug", clean);
      setDraft(null);
      setError(null);
    },
  };
}

type PendingAction = "publish" | "unpublish" | "schedule" | "unschedule" | "save" | "delete";

/**
 * Publishing, scheduling, saving and deleting. Each one saves straight
 * away and reports the result; a refused change is rolled back so the
 * screen never shows a state the server doesn't have.
 */
export function usePostPublishing(access: PostEditorAccess) {
  const router = useRouter();
  const status = store((state) => state.activePost?.status ?? "draft");
  const scheduledAtValue = store((state) => state.activePost?.scheduled_at ?? null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const scheduledAt =
    status !== "published" && scheduledAtValue && new Date(scheduledAtValue) > new Date()
      ? new Date(scheduledAtValue)
      : null;

  async function commit(action: PendingAction, changes: Partial<PostInsert>, success: string) {
    flushEditorContent();
    const { activePost, updateField, savePost } = store.getState();
    if (!activePost) return false;
    const previous = Object.fromEntries(
      Object.keys(changes).map((key) => [key, activePost[key as keyof EditablePost]])
    );

    setPending(action);
    try {
      for (const [key, value] of Object.entries(changes)) {
        updateField(key as keyof PostInsert, value as never, false);
      }
      await savePost();
      const { hasError, error } = store.getState();
      if (hasError) {
        for (const [key, value] of Object.entries(previous)) {
          updateField(key as keyof PostInsert, value as never, false);
        }
        toast.error(error ?? "That didn't save. Check your connection and try again.");
        return false;
      }
      toast.success(success);
      return true;
    } finally {
      setPending(null);
    }
  }

  const needsTitle = () => {
    if (store.getState().activePost?.title?.trim()) return false;
    toast.error("Add a title first.");
    return true;
  };

  return {
    status,
    isPublished: status === "published",
    scheduledAt,
    pending,
    canPublish: access.canPublish,
    canDelete: access.canDelete,

    publish: () =>
      !needsTitle() && commit("publish", { status: "published", scheduled_at: null }, "Published"),
    unpublish: () => commit("unpublish", { status: "draft" }, "Moved back to drafts"),
    schedule: (date: Date) => {
      if (needsTitle()) return Promise.resolve(false);
      if (!(date.getTime() > Date.now())) {
        toast.error("Pick a time in the future.");
        return Promise.resolve(false);
      }
      return commit(
        "schedule",
        { scheduled_at: date },
        `Scheduled for ${date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
      );
    },
    unschedule: () => commit("unschedule", { scheduled_at: null }, "Schedule removed"),

    saveNow: async () => {
      flushEditorContent();
      setPending("save");
      try {
        await store.getState().savePost();
        const { hasError, error } = store.getState();
        if (hasError) toast.error(error ?? "That didn't save. Check your connection and try again.");
      } finally {
        setPending(null);
      }
    },

    moveToBin: async () => {
      const postId = store.getState().activePost?.post_id;
      if (!postId) return;
      setPending("delete");
      try {
        flushEditorContent();
        await store.getState().savePost();
        await deletePost(postId);
        toast.success("Moved to the bin. You can restore it from Posts.");
        router.push("/dashboard/posts");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "The post couldn't be deleted.");
      } finally {
        setPending(null);
      }
    },
  };
}

/** Save state for the header: saving, saved at, or why it failed. */
export function usePostSaveStatus() {
  const isSaving = store((state) => state.isSaving);
  const isDirty = store((state) => state.isDirty);
  const hasError = store((state) => state.hasError);
  const error = store((state) => state.error);
  const lastUpdate = store((state) => state.lastUpdate);
  return { isSaving, isDirty, hasError, error, lastUpdate: lastUpdate ? new Date(lastUpdate) : null };
}

/** Word and character counts, and an estimated reading time. */
export function useEditorStats(editor: Editor | null) {
  const stats = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const storage = current?.storage.characterCount;
      return storage ? { words: storage.words(), characters: storage.characters() } : { words: 0, characters: 0 };
    },
  });
  const words = stats?.words ?? 0;
  return {
    words,
    characters: stats?.characters ?? 0,
    readingMinutes: Math.max(1, Math.round(words / 238)),
  };
}
