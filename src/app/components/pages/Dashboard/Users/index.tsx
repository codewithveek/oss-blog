"use client";
import { format } from "date-fns";
import { PencilIcon, PlusIcon, SearchIcon } from "lucide-react";
import { DashboardPageHeader } from "@/src/components/dashboard/page-header";
import { StatusBadge, type StatusTone } from "@/src/components/dashboard/status-badge";
import { UserEditorDialog } from "@/src/components/dashboard/users/user-editor";
import { Pagination } from "@/src/components/pagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Skeleton } from "@/src/components/ui/skeleton";
import { useCan } from "@/src/hooks/use-can";
import { useUsersAdmin } from "@/src/hooks/use-users-admin";
import { getInitials } from "@/src/lib/content/post";

const statusTone: Record<string, StatusTone> = {
  active: "success",
  inactive: "neutral",
  banned: "danger",
  deleted: "danger",
};

export default function UsersDashboard() {
  const admin = useUsersAdmin();
  const { can, userId } = useCan();
  const canEdit = can("users:edit");

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Users"
        description={admin.isLoading ? undefined : `${admin.total.toLocaleString()} ${admin.total === 1 ? "account" : "accounts"}`}
        actions={
          can("users:write") && (
            <Button onClick={admin.openCreate}>
              <PlusIcon />
              Add user
            </Button>
          )
        }
      />

      <div className="rounded-xl border bg-background shadow-xs">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative sm:w-80">
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              type="search"
              aria-label="Search users"
              placeholder="Search name, email or username"
              value={admin.search}
              onChange={(event) => admin.setSearch(event.target.value)}
              className="pl-10"
            />
          </div>
          <select
            aria-label="Role"
            value={admin.role}
            onChange={(event) => admin.setRole(event.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm capitalize shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:ml-auto"
          >
            <option value="">All roles</option>
            {admin.roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs font-semibold text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">User</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="hidden px-4 py-3 md:table-cell">Status</th>
                <th scope="col" className="hidden px-4 py-3 lg:table-cell">Sign-in</th>
                <th scope="col" className="hidden px-4 py-3 lg:table-cell">Joined</th>
                {canEdit && <th scope="col" className="w-12 px-4 py-3"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {admin.isLoading
                ? [0, 1, 2, 3, 4].map((row) => (
                    <tr key={row}>
                      <td colSpan={6} className="px-4 py-4"><Skeleton className="h-8 w-full" /></td>
                    </tr>
                  ))
                : admin.users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            {user.avatar && <AvatarImage src={user.avatar} alt="" />}
                            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {user.name}
                              {user.auth_id === userId && <span className="ml-2 text-xs font-normal text-subtle-foreground">(you)</span>}
                            </p>
                            <p className="truncate text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">{admin.roleName(user.role_id)}</td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <StatusBadge tone={statusTone[user.account_status ?? "active"] ?? "neutral"}>
                          {user.account_status === "inactive" ? "deactivated" : user.account_status ?? "active"}
                        </StatusBadge>
                        {user.auth_type === "local" && !user.email_verified && (
                          <span className="ml-2 text-xs text-warning">unverified</span>
                        )}
                      </td>
                      <td className="hidden px-4 py-3 capitalize text-muted-foreground lg:table-cell">
                        {user.auth_type === "local" ? "Password" : user.auth_type}
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground lg:table-cell">
                        {user.created_at ? format(new Date(user.created_at), "d MMM yyyy") : "—"}
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${user.name}`} onClick={() => admin.openEdit(user)}>
                            <PencilIcon />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
            </tbody>
          </table>
          {!admin.isLoading && !admin.users.length && (
            <p className="px-4 py-16 text-center text-muted-foreground">
              {admin.isError ? "Users couldn't be loaded." : "No users match these filters."}
            </p>
          )}
        </div>

        <Pagination
          currentPage={admin.page}
          totalPages={admin.totalPages}
          onPageChange={admin.setPage}
          isLoading={admin.isFetching}
          className="mx-4 mb-4 pt-4"
        />
      </div>

      <UserEditorDialog
        editor={admin.editor}
        roles={admin.roles}
        currentUserId={userId}
        isSaving={admin.isSaving}
        error={admin.saveError}
        onClose={admin.closeEditor}
        onSubmit={admin.submit}
      />
    </div>
  );
}
