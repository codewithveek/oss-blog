import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/src/db";
import { users } from "@/src/db/schemas";

/**
 * The public profile of an author: only fields safe to show anyone. Never
 * returns email, password hash, role or account status.
 */
export async function getPublicAuthor(username: string) {
  const author = await db.query.users.findFirst({
    where: and(
      eq(users.username, username.trim().toLowerCase()),
      ne(users.account_status, "deleted")
    ),
    columns: {
      auth_id: true,
      name: true,
      username: true,
      avatar: true,
      bio: true,
      title: true,
    },
  });
  return author ?? null;
}

export type PublicAuthor = NonNullable<Awaited<ReturnType<typeof getPublicAuthor>>>;
