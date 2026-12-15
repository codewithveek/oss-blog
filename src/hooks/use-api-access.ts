"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createPersonalKey,
  disconnectApp,
  getApiAccess,
  revokePersonalKey,
  type ConnectedApp,
  type NewKeyInput,
  type PersonalKey,
} from "@/src/services/api-access";

const QUERY_KEY = ["api-access"];

/** AI & MCP screen: personal keys (create, show once, revoke) and connected apps. */
export function useApiAccess() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({ queryKey: QUERY_KEY, queryFn: getApiAccess });
  const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

  const [creating, setCreating] = useState(false);
  /** The secret of the key just created, shown until the dialog closes. */
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<PersonalKey | null>(null);
  const [disconnecting, setDisconnecting] = useState<ConnectedApp | null>(null);

  const create = useMutation({
    mutationFn: (input: NewKeyInput) => createPersonalKey(input),
    onSuccess: ({ token }) => {
      setNewSecret(token);
      refresh();
    },
  });

  const revoke = useMutation({
    mutationFn: (id: number) => revokePersonalKey(id),
    onSuccess: () => {
      toast.success("Key revoked. Apps using it can no longer connect.");
      setRevoking(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const disconnect = useMutation({
    mutationFn: (clientId: string) => disconnectApp(clientId),
    onSuccess: () => {
      toast.success("App disconnected.");
      setDisconnecting(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    keys: data?.tokens ?? [],
    apps: data?.apps ?? [],
    isLoading: isPending,
    isError,

    creating,
    openCreate: () => {
      create.reset();
      setNewSecret(null);
      setCreating(true);
    },
    closeCreate: () => {
      setCreating(false);
      setNewSecret(null);
    },
    createKey: (input: NewKeyInput) => create.mutate(input),
    isCreatingKey: create.isPending,
    createError: create.error?.message ?? null,
    newSecret,

    revoking,
    setRevoking,
    revokeKey: () => revoking && revoke.mutate(revoking.id),
    isRevoking: revoke.isPending,

    disconnecting,
    setDisconnecting,
    disconnectApp: () => disconnecting && disconnect.mutate(disconnecting.client_id),
    isDisconnecting: disconnect.isPending,
  };
}

export const KEY_EXPIRY_OPTIONS = [
  { value: "30", label: "In 30 days", days: 30 },
  { value: "90", label: "In 90 days", days: 90 },
  { value: "365", label: "In a year", days: 365 },
  { value: "never", label: "Never", days: null },
] as const;

/** Fields of the "create a key" form. */
export function useNewKeyForm(onSubmit: (input: NewKeyInput) => void) {
  const [name, setName] = useState("");
  const [allowWrite, setAllowWrite] = useState(true);
  const [expiry, setExpiry] = useState<(typeof KEY_EXPIRY_OPTIONS)[number]["value"]>("90");

  return {
    name,
    setName,
    allowWrite,
    setAllowWrite,
    expiry,
    setExpiry,
    submit: (event: React.FormEvent) => {
      event.preventDefault();
      onSubmit({
        name: name.trim(),
        scope: allowWrite ? "read write" : "read",
        expiresInDays: (KEY_EXPIRY_OPTIONS.find((option) => option.value === expiry) ?? KEY_EXPIRY_OPTIONS[1]).days,
      });
    },
    canSubmit: !!name.trim(),
  };
}
