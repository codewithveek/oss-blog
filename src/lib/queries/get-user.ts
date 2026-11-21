import "server-only";
import { db } from "@/src/db";
import { users } from "@/src/db/schemas";
import { eq, or } from "drizzle-orm";
import { unstable_cache } from "next/cache";

export const getUser = unstable_cache(
  async (emailOrAuthId: string, withPassword: boolean = true) => {
    const _emailOrAuthId = emailOrAuthId.toLowerCase();
    const cols = withPassword
      ? undefined
      : {
          password: false,
        };
    const user = await db.query.users.findFirst({
      where: or(
        eq(users.email, _emailOrAuthId),
        eq(users.username, _emailOrAuthId),
        eq(users.auth_id, _emailOrAuthId),
      ),
      columns: cols,
    });
    return user;
  },
  undefined,
  { tags: ["getUser"], revalidate: 10 },
);

/**
 * A user with their role's permissions, looked up by email, username or
 * auth id. Uncached: sign-in uses this so password and status changes take
 * effect immediately and password hashes never land in the data cache.
 */
export async function findUserWithPermissions(
  emailOrAuthId: string,
  withPassword: boolean = true,
) {
  const _emailOrAuthId = emailOrAuthId.toLowerCase();
  const cols = withPassword
    ? undefined
    : {
        password: false,
      };
  const user = await db.query.users.findFirst({
    where: or(
      eq(users.email, _emailOrAuthId),
      eq(users.username, _emailOrAuthId),
      eq(users.auth_id, _emailOrAuthId),
    ),
    columns: cols,
    with: {
      role: {
        with: {
          permissions: {
            with: {
              permission: true,
            },
          },
        },
      },
    },
  });
  if (!user) return undefined;

  const userPermissions = Array.from(
    new Set(user.role?.permissions.map((rp) => rp.permission.name) || []),
  );
  return {
    ...user,
    permissions: userPermissions,
  };
}

/** Cached variant without the password, for session refreshes. */
export const getUserWithPermissions = unstable_cache(
  (emailOrAuthId: string) => findUserWithPermissions(emailOrAuthId, false),
  undefined,
  { tags: ["getUserWithPermissions"], revalidate: 10 },
);
