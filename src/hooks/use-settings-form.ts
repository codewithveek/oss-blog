"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { fetchAllSettings, saveSettings } from "@/src/services/settings";
import type { SettingEntry, SiteSettings } from "@/src/types";

type Edits = Record<string, Partial<SettingEntry>>;

/**
 * Settings form state: server values plus local edits. Only changed
 * settings are sent on save. Secret values are never shown: a secret is
 * "set" when it has a stored value, and typing replaces it.
 */
export function useSettingsForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Edits>({});

  const { data: saved, isPending, isError } = useQuery({
    queryKey: ["settings", "all"],
    queryFn: fetchAllSettings,
  });

  const current = useMemo(() => {
    if (!saved) return undefined;
    const merged = { ...saved } as SiteSettings;
    for (const [key, edit] of Object.entries(edits)) {
      merged[key] = { ...saved[key], ...edit } as SettingEntry;
    }
    return merged;
  }, [saved, edits]);

  const changedKeys = Object.keys(edits).filter((key) => {
    const before = saved?.[key];
    const after = current?.[key];
    return before?.value !== after?.value || Boolean(before?.enabled) !== Boolean(after?.enabled);
  });

  const { mutate, isPending: isSaving } = useMutation({
    mutationFn: () =>
      saveSettings(Object.fromEntries(changedKeys.map((key) => [key, current![key]]))),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      setEdits({});
      toast.success("Settings saved");
      // Public pages read settings on the server; refresh them.
      router.refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const edit = (key: string, change: Partial<SettingEntry>) =>
    setEdits((previous) => ({ ...previous, [key]: { ...previous[key], ...change } }));

  return {
    settings: current,
    isLoading: isPending,
    isError,
    value: (key: string) => current?.[key]?.value ?? "",
    enabled: (key: string) => Boolean(current?.[key]?.enabled),
    /** True when a secret has a stored value that hasn't been edited. */
    hasSavedSecret: (key: string) => Boolean(saved?.[key]?.value) && !(key in edits && "value" in edits[key]),
    setValue: (key: string, value: string) => edit(key, { value }),
    setEnabled: (key: string, enabled: boolean) => edit(key, { enabled }),
    changedCount: changedKeys.length,
    save: () => mutate(),
    isSaving,
    discard: () => setEdits({}),
  };
}

export type SettingsForm = ReturnType<typeof useSettingsForm>;
