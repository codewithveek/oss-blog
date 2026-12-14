import { create } from "zustand";
import { debounce, isEqual } from "lodash";
import axios from "axios";
import type { PostInsert, PostSelectForEditing } from "../types";
import { generateSlug } from "../utils";

type PostDraft = NonNullable<PostSelectForEditing>;

type EditorPostManagerState = {
  activePost: PostDraft | null;
  isDirty: boolean;
  isSaving: boolean;
  hasError: boolean;
  /** Why the last save failed, when the server said. */
  error: string | null;
  lastUpdate: string | Date | null;
};

type EditorPostManagerActions = {
  setPost: (post: PostSelectForEditing | null) => void;
  updateField: <K extends keyof PostInsert>(
    key: K,
    value: PostInsert[K],
    shouldAutosave?: boolean,
    updateSlug?: boolean
  ) => void;
  savePost: () => Promise<void>;
  setIsSaving: (isSaving: boolean) => void;
  setIsDirty: (isDirty: boolean) => void;
  setHasError: (hasError: boolean) => void;
};

type DraftSession = {
  savedDraft: PostDraft;
  pendingSave: Promise<void> | null;
};

function changedFields(draft: PostDraft, savedDraft: PostDraft) {
  return Object.fromEntries(
    Object.entries(draft).filter(
      ([key, value]) =>
        value !== undefined && !isEqual(value, savedDraft[key as keyof PostDraft])
    )
  ) as Partial<PostDraft>;
}

/** The server's reason for refusing a save, if it gave one. */
function saveErrorMessage(error: unknown) {
  const data = (error as { response?: { data?: { message?: string; error?: string } } })?.response?.data;
  return data?.message || data?.error || null;
}

function hasChanges(draft: PostDraft, savedDraft: PostDraft) {
  return Object.keys(changedFields(draft, savedDraft)).length > 0;
}

export const useEditorPostManagerStore = create<
  EditorPostManagerState & EditorPostManagerActions
>((set, get) => {
  let activeSession: DraftSession | null = null;

  async function persistDraft(session: DraftSession, draft: PostDraft) {
    set({ isSaving: true });

    try {
      const { status, data } = await axios.put<{
        data: PostDraft;
        message: string;
        lastUpdate: string | Date;
      }>(`/api/posts/${draft.post_id}`, changedFields(draft, session.savedDraft));

      if (status < 200 || status >= 300 || !data.data) {
        throw new Error("Failed to update post");
      }

      if (session !== activeSession) return;

      const currentDraft = get().activePost;
      if (!currentDraft) return;

      // A save acknowledges its snapshot; edits made in flight still belong to the writer.
      const unsavedEdits = changedFields(currentDraft, draft);
      session.savedDraft = data.data;
      const nextDraft = { ...data.data, ...unsavedEdits };

      set({
        activePost: nextDraft,
        lastUpdate: data.lastUpdate,
        isDirty: hasChanges(nextDraft, session.savedDraft),
        hasError: false,
        error: null,
        isSaving: false,
      });
    } catch (error) {
      if (session !== activeSession) return;
      set({ isDirty: true, hasError: true, error: saveErrorMessage(error), isSaving: false });
      console.error("Penstack couldn't save this draft:", error);
    }
  }

  async function saveDraft(): Promise<void> {
    const session = activeSession;
    if (!session) return;

    if (session.pendingSave) {
      await session.pendingSave;
      if (session !== activeSession || get().hasError) return;
      return saveDraft();
    }

    const draft = get().activePost;
    if (!draft) return;
    if (!hasChanges(draft, session.savedDraft)) {
      set({ isDirty: false });
      return;
    }

    session.pendingSave = persistDraft(session, draft);
    try {
      await session.pendingSave;
    } finally {
      session.pendingSave = null;
    }
  }

  const autosave = debounce(saveDraft, 1000);

  return {
    activePost: null,
    isDirty: false,
    isSaving: false,
    hasError: false,
    error: null,
    lastUpdate: null,

    setPost: (post) => {
      autosave.cancel();
      activeSession = post ? { savedDraft: post, pendingSave: null } : null;
      set({
        activePost: post || null,
        isDirty: false,
        isSaving: false,
        hasError: false,
        error: null,
        lastUpdate: post?.updated_at || null,
      });
    },

    updateField: (key, value, shouldAutosave = true, updateSlug = false) => {
      const draft = get().activePost;
      if (!draft || !activeSession) return;

      const nextDraft = { ...draft, [key]: value };
      if (key === "title" && updateSlug) {
        nextDraft.slug = generateSlug(value as string);
      }

      const isDirty = hasChanges(nextDraft, activeSession.savedDraft);
      set({ activePost: nextDraft, isDirty });

      if (shouldAutosave && (isDirty || activeSession.pendingSave)) autosave();
      else if (!isDirty) autosave.cancel();
    },

    savePost: async () => {
      autosave.cancel();
      await saveDraft();
    },

    setIsSaving: (isSaving) => set({ isSaving }),
    setIsDirty: (isDirty) => set({ isDirty }),
    setHasError: (hasError) => set({ hasError }),
  };
});
