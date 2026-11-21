"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { toast } from "sonner";
import {
  createUser,
  listRoles,
  listUsers,
  updateUser,
  type AdminUser,
  type UserForm,
} from "@/src/services/users-admin";

const PAGE_SIZE = 20;

/** Editor state: a new account, or an existing one being changed. */
export type UserEditor = { mode: "create" } | { mode: "edit"; user: AdminUser };

/** Users screen: URL-backed search, role filter and paging, plus add/edit. */
export function useUsersAdmin() {
  const queryClient = useQueryClient();
  const [params, setParams] = useQueryStates({
    q: parseAsString.withDefault(""),
    role: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const [search, setSearch] = useState(params.q);
  const [editor, setEditor] = useState<UserEditor | null>(null);

  useEffect(() => {
    const value = search.trim();
    if (value === params.q) return;
    const timer = setTimeout(() => setParams({ q: value || null, page: 1 }), 350);
    return () => clearTimeout(timer);
  }, [search, params.q, setParams]);

  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: ["users-admin", params],
    queryFn: () => listUsers({ search: params.q, role: params.role, page: params.page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
  const { data: roles = [] } = useQuery({ queryKey: ["roles"], queryFn: listRoles, staleTime: Infinity });

  const save = useMutation({
    mutationFn: async (form: UserForm) => {
      if (editor?.mode === "edit") {
        const original = editor.user;
        // Send only what changed; the server checks each change separately.
        const changes = Object.fromEntries(
          Object.entries(form).filter(([key, value]) =>
            key === "password" ? Boolean(value) : value !== (original as Record<string, unknown>)[key]
          )
        ) as Partial<UserForm>;
        if (Object.keys(changes).length) await updateUser(original.auth_id!, changes);
        return "Account updated";
      }
      await createUser(form);
      return "Account created";
    },
    onSuccess: (message) => {
      toast.success(message);
      setEditor(null);
      queryClient.invalidateQueries({ queryKey: ["users-admin"] });
    },
  });

  return {
    users: data?.data ?? [],
    total: data?.meta?.total ?? 0,
    totalPages: data?.meta?.totalPages ?? 0,
    isLoading: isPending,
    isFetching,
    isError,
    roles,
    roleName: (roleId: number | null | undefined) =>
      roles.find((role) => role.id === roleId)?.name?.replace(/_/g, " ") ?? "—",
    search,
    setSearch,
    role: params.role,
    setRole: (role: string) => setParams({ role: role || null, page: 1 }),
    page: params.page,
    setPage: (page: number) => setParams({ page }),
    editor,
    openCreate: () => setEditor({ mode: "create" }),
    openEdit: (user: AdminUser) => setEditor({ mode: "edit", user }),
    closeEditor: () => {
      setEditor(null);
      save.reset();
    },
    submit: (form: UserForm) => save.mutate(form),
    isSaving: save.isPending,
    saveError: save.error?.message ?? null,
  };
}
