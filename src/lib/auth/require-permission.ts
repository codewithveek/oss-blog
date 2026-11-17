import "server-only";
import { redirect } from "next/navigation";
import type { TPermissions } from "@/src/types";
import { getSession } from "./next-auth";

/**
 * Server-side guard for dashboard pages: sends people without the
 * permission back to the dashboard home (or sign-in when signed out).
 * Client-side guards only hide UI; this stops the page rendering at all.
 */
export async function requirePermission(permission: TPermissions) {
  const session = await getSession();
  if (!session?.user) redirect("/auth/signin");
  if (!session.user.permissions?.includes(permission)) redirect("/dashboard?denied=1");
  return session.user;
}
