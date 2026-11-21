import "server-only";
import { hash } from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/src/db";
import { roles, users } from "@/src/db/schemas";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/auth/password";
import { generateUniqueUsername } from "@/src/lib/queries/create-user";
import type { TPermissions } from "@/src/types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = ["active", "inactive", "banned", "deleted"] as const;
type Status = (typeof STATUSES)[number];

type Actor = { id: string; permissions: readonly TPermissions[] };
type Result<T> = { ok: true; value: T } | { ok: false; status: number; error: string };
const fail = (status: number, error: string) => ({ ok: false, status, error }) as const;

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : undefined;

async function roleExists(roleId: number) {
  const role = await db.query.roles.findFirst({ where: eq(roles.id, roleId), columns: { id: true } });
  return Boolean(role);
}

async function emailTaken(email: string, exceptAuthId?: string) {
  const user = await db.query.users.findFirst({
    where: exceptAuthId ? and(eq(users.email, email), ne(users.auth_id, exceptAuthId)) : eq(users.email, email),
    columns: { id: true },
  });
  return Boolean(user);
}

async function usernameTaken(username: string, exceptAuthId: string) {
  const user = await db.query.users.findFirst({
    where: and(eq(users.username, username), ne(users.auth_id, exceptAuthId)),
    columns: { id: true },
  });
  return Boolean(user);
}

/**
 * Validates an account created from the dashboard. Admin-created accounts
 * are marked verified (the admin vouches for the address) so they can sign
 * in; without a role they get "subscriber".
 */
export async function buildNewUser(body: Record<string, unknown>): Promise<Result<typeof users.$inferInsert>> {
  const name = text(body.name, 120);
  const email = text(body.email, 255)?.toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!name) return fail(400, "Name is required");
  if (!email || !EMAIL.test(email)) return fail(400, "Enter a valid email address");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return fail(400, `The password needs at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  if (await emailTaken(email)) return fail(409, "An account with this email already exists");

  let roleId = Number(body.role_id);
  if (!roleId) {
    const subscriber = await db.query.roles.findFirst({ where: eq(roles.name, "subscriber"), columns: { id: true } });
    roleId = subscriber?.id ?? 0;
  }
  if (!(await roleExists(roleId))) return fail(400, "Choose a valid role");

  return {
    ok: true,
    value: {
      name,
      email,
      password: await hash(password, 10),
      username: await generateUniqueUsername(text(body.username, 60) || email.split("@")[0]),
      role_id: roleId,
      bio: text(body.bio, 255) || null,
      title: text(body.title, 100) || null,
      avatar: text(body.avatar, 255) || null,
      auth_type: "local",
      email_verified: true,
    },
  };
}

/**
 * Validates changes to an account. Anyone may edit their own profile;
 * changing someone else, any email, role or status needs users:edit. Nobody
 * can change their own role or status, so admins can't lock themselves out.
 */
export async function buildUserUpdate(
  target: { auth_id: string | null; auth_type: string | null },
  body: Record<string, unknown>,
  actor: Actor
): Promise<Result<Partial<typeof users.$inferInsert>>> {
  const isSelf = target.auth_id === actor.id;
  const canManage = actor.permissions.includes("users:edit");
  if (!isSelf && !canManage) return fail(403, "You can't edit this account");

  const update: Partial<typeof users.$inferInsert> = {};
  const name = text(body.name, 120);
  if (body.name !== undefined) {
    if (!name) return fail(400, "Name is required");
    update.name = name;
  }
  for (const field of ["bio", "title", "avatar"] as const) {
    if (body[field] !== undefined) update[field] = text(body[field], field === "title" ? 100 : 255) || null;
  }

  if (body.username !== undefined) {
    const username = text(body.username, 60)?.toLowerCase();
    if (!username || !/^[a-z0-9][a-z0-9_-]*$/.test(username)) {
      return fail(400, "Usernames use lowercase letters, numbers, hyphens and underscores");
    }
    if (await usernameTaken(username, target.auth_id!)) return fail(409, "That username is taken");
    update.username = username;
  }

  if (body.email !== undefined) {
    const email = text(body.email, 255)?.toLowerCase();
    if (!canManage) return fail(403, "Ask an administrator to change your email address");
    if (!email || !EMAIL.test(email)) return fail(400, "Enter a valid email address");
    if (await emailTaken(email, target.auth_id!)) return fail(409, "Another account uses this email");
    update.email = email;
  }

  if (body.role_id !== undefined) {
    if (!canManage || isSelf) return fail(403, "You can't change your own role");
    const roleId = Number(body.role_id);
    if (!(await roleExists(roleId))) return fail(400, "Choose a valid role");
    update.role_id = roleId;
  }

  if (body.account_status !== undefined) {
    if (!canManage || isSelf) return fail(403, "You can't change your own account status");
    if (!STATUSES.includes(body.account_status as Status)) return fail(400, "Unknown status");
    update.account_status = body.account_status as Status;
  }

  if (typeof body.password === "string" && body.password) {
    if (target.auth_type !== "local") return fail(400, "This account signs in with Google and has no password");
    if (body.password.length < MIN_PASSWORD_LENGTH) {
      return fail(400, `The password needs at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    update.password = await hash(body.password, 10);
  }

  return { ok: true, value: update };
}
