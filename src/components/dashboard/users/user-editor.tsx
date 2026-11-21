"use client";
import { useId } from "react";
import { PasswordInput } from "@/src/components/auth/password-input";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import type { UserEditor } from "@/src/hooks/use-users-admin";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/auth/password";
import type { UserForm } from "@/src/services/users-admin";
import type { RolesSelect } from "@/src/types";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Deactivated" },
  { value: "banned", label: "Banned" },
];

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60";

/** Add or edit an account. Uses native selects so the form posts plain values. */
export function UserEditorDialog({
  editor,
  roles,
  currentUserId,
  isSaving,
  error,
  onClose,
  onSubmit,
}: {
  editor: UserEditor | null;
  roles: RolesSelect[];
  currentUserId?: string;
  isSaving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (form: UserForm) => void;
}) {
  const id = useId();
  const user = editor?.mode === "edit" ? editor.user : null;
  const isSelf = user?.auth_id === currentUserId;
  const isGoogle = user?.auth_type === "google";
  const defaultRole = roles.find((role) => role.name === "subscriber")?.id ?? roles[0]?.id;

  return (
    <Dialog open={editor !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{user ? `Edit ${user.name}` : "Add a user"}</DialogTitle>
          <DialogDescription>
            {user
              ? "Changes apply the next time they sign in."
              : "The account can sign in straight away with this email and password."}
          </DialogDescription>
        </DialogHeader>

        <form
          id={id}
          key={user?.auth_id ?? "new"}
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const value = (key: string) => (data.has(key) ? String(data.get(key)).trim() : undefined);
            onSubmit({
              name: value("name") ?? "",
              email: value("email") ?? "",
              username: value("username"),
              title: value("title"),
              bio: value("bio"),
              role_id: Number(value("role_id") ?? user?.role_id),
              account_status: value("account_status"),
              password: value("password") || undefined,
            });
          }}
        >
          <Field id={`${id}-name`} label="Name">
            <Input id={`${id}-name`} name="name" required defaultValue={user?.name ?? ""} />
          </Field>
          <Field id={`${id}-email`} label="Email">
            <Input id={`${id}-email`} name="email" type="email" required defaultValue={user?.email ?? ""} />
          </Field>
          {user && (
            <>
              <Field id={`${id}-username`} label="Username">
                <Input id={`${id}-username`} name="username" defaultValue={user.username ?? ""} />
              </Field>
              <Field id={`${id}-title`} label="Title" hint="e.g. Senior Editor">
                <Input id={`${id}-title`} name="title" defaultValue={user.title ?? ""} />
              </Field>
              <Field id={`${id}-bio`} label="Bio" className="sm:col-span-2">
                <Textarea id={`${id}-bio`} name="bio" rows={2} defaultValue={user.bio ?? ""} className="bg-background px-3.5 py-2.5 shadow-xs md:text-sm" />
              </Field>
            </>
          )}
          <Field id={`${id}-role`} label="Role" hint={isSelf ? "You can't change your own role." : undefined}>
            <select id={`${id}-role`} name="role_id" className={selectClass} disabled={isSelf} defaultValue={user?.role_id ?? defaultRole}>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>
          {user && (
            <Field id={`${id}-status`} label="Status">
              <select id={`${id}-status`} name="account_status" className={selectClass} disabled={isSelf} defaultValue={user.account_status ?? "active"}>
                {STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {!isGoogle && (
            <Field
              id={`${id}-password`}
              label={user ? "New password" : "Password"}
              hint={user ? "Leave empty to keep the current one." : `At least ${MIN_PASSWORD_LENGTH} characters.`}
              className="sm:col-span-2"
            >
              <PasswordInput
                id={`${id}-password`}
                name="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required={!user}
              />
            </Field>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">
              {error}
            </p>
          )}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" form={id} disabled={isSaving}>
            {isSaving ? "Saving…" : user ? "Save changes" : "Add user"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  id,
  label,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
