import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/src/db";
import { roles, users } from "@/src/db/schemas";
import { eq } from "drizzle-orm";
import { UserInsert } from "@/src/types";
import { generateSlug } from "@/src/utils";

/** Role given to people who create their own account. */
const SELF_SIGNUP_ROLE = "subscriber";

async function getSelfSignupRoleId() {
  const role = await db.query.roles.findFirst({
    where: eq(roles.name, SELF_SIGNUP_ROLE),
    columns: { id: true },
  });
  if (!role) throw new Error(`The "${SELF_SIGNUP_ROLE}" role is missing; run the base seed.`);
  return role.id;
}

/**
 * A username derived from `base` that no one else has: "ada", then "ada-2",
 * "ada-3"... Usernames identify author pages, so they must be unique.
 */
export async function generateUniqueUsername(base: string) {
  const root = generateSlug(base).slice(0, 40) || "user";
  for (let attempt = 1; attempt <= 50; attempt++) {
    const candidate = attempt === 1 ? root : `${root}-${attempt}`;
    const taken = await db.query.users.findFirst({
      where: eq(users.username, candidate),
      columns: { id: true },
    });
    if (!taken) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function createUser({
  name,
  email,
  password,
  username,
}: {
  name: string;
  email: string;
  password: string;
  username: string;
}) {
  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const [userRes] = await db
      .insert(users)
      .values({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        username: await generateUniqueUsername(username),
        auth_type: "local",
        email_verified: true,
        // Looked up by name: a hard-coded id gave new accounts the
        // moderator role, with dashboard access.
        role_id: await getSelfSignupRoleId(),
      })
      .$returningId();
    const user = await db.query.users.findFirst({
      where: eq(users.id, userRes.id),
      columns: {
        password: false,
      },
    });
    return user;
  } catch (error) {
    console.log(error);
    throw new Error("Error creating user");
  }
}
export async function createOauthUser({
  auth_id,
  name,
  email,
  username,
  avatar,
  auth_type,
  role_id,
}: {
  auth_id: string;
  name: string;
  email: string;
  username?: string;
  avatar?: string;
  auth_type: NonNullable<UserInsert["auth_type"]>;
  role_id: number;
}) {
  try {
    const [userRes] = await db
      .insert(users)
      .values({
        name,
        email,
        role_id,
        username,
        auth_type,
        avatar,
      })
      .$returningId();
    const user = await db.query.users.findFirst({
      where: eq(users.id, userRes.id),
      columns: {
        password: false,
      },
    });
    return user;
  } catch (error) {
    throw new Error("Error creating user");
  }
}
