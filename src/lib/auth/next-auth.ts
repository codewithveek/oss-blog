import "server-only";
import { type AuthOptions, getServerSession } from "next-auth";
import { eq, or, and } from "drizzle-orm";
import { type User } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { db } from "@/src/db";
import { roles, users } from "@/src/db/schemas";
import {
  JWT,
  encode,
  decode,
  JWTDecodeParams,
  JWTEncodeParams,
} from "next-auth/jwt";
import { TPermissions, UserInsert } from "@/src/types";
import { findUserWithPermissions, getUserWithPermissions } from "../queries/get-user";
import { generateUniqueUsername } from "../queries/create-user";
import { AUTH_MESSAGES } from "./messages";
import { basePath, hasBasePath, withBasePath } from "../base-path";

// next-auth derives its own endpoint path from NEXTAUTH_URL. Under a base path
// it must include it (e.g. https://example.com/blog/api/auth); fill it in from
// the site URL when it isn't set explicitly.
if (basePath && !process.env.NEXTAUTH_URL && process.env.NEXT_PUBLIC_SITE_URL) {
  const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL).origin;
  process.env.NEXTAUTH_URL = `${origin}${withBasePath("/api/auth")}`;
}

interface CustomUser extends User {
  id: string;
  role_id: number;
  auth_type: UserInsert["auth_type"];
  username: string;
  avatar: string;
  permissions: TPermissions[];
}

function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}
async function getSubscriberRoleId(): Promise<number> {
  const subscriberRole = await db.query.roles.findFirst({
    where: eq(roles.name, "subscriber"),
  });
  return subscriberRole?.id as number;
}
function checkUserAuthType(
  user: { auth_type: string; email: string },
  provider: "google" | "credentials"
): string | false {
  // Password accounts are stored as "local" and sign in with "credentials".
  const accountProvider = user.auth_type === "local" ? "credentials" : user.auth_type;
  if (accountProvider === provider) return false;
  if (user.auth_type === "local") return AUTH_MESSAGES.usesPassword;
  if (user.auth_type === "google") return AUTH_MESSAGES.usesGoogle;
  // e.g. GitHub, which is no longer offered.
  return AUTH_MESSAGES.providerUnavailable;
}

async function findExistingUserByEmail(email: string) {
  const normalizedEmail = normalizeEmail(email);
  return await db.query.users.findFirst({
    where: eq(users.email, normalizedEmail),
  });
}

const authOptions: AuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    // The core handler uses this verbatim, so it needs the base path.
    // (The dashboard proxy adds it on its own; see src/proxy.ts.)
    signIn: withBasePath("/auth/signin"),
    // Show sign-in errors (e.g. from Google) on our sign-in screen.
    error: withBasePath("/auth/signin"),
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      async profile(profile) {
        const email = normalizeEmail(profile.email);
        const roleId = await getSubscriberRoleId();
        return {
          id: profile.sub,
          name: profile.name,
          email: email,
          avatar: profile.picture,
          username: profile.email.split("@")[0],
          auth_type: "google",
          role_id: roleId,
          image: profile.picture,
        } as CustomUser;
      },
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        emailOrUsername: { label: "Email or Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.emailOrUsername || !credentials?.password) {
          throw new Error(AUTH_MESSAGES.invalidCredentials);
        }

        // Uncached, so a changed password or status applies immediately.
        const user = await findUserWithPermissions(credentials.emailOrUsername);
        if (!user || !user.password) {
          throw new Error(AUTH_MESSAGES.invalidCredentials);
        }

        const isValid = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isValid) {
          throw new Error(AUTH_MESSAGES.invalidCredentials);
        }
        if (user.account_status && user.account_status !== "active") {
          throw new Error(AUTH_MESSAGES.accountDisabled);
        }

        return {
          name: user.name,
          email: user.email,
          id: user?.auth_id,
          image: user.avatar as string,
          role_id: user.role_id,
          permissions: user.permissions,
          auth_type: "local",
          username: user.username,
        } as CustomUser;
      },
    }),
  ],
  jwt: {
    async encode(params: JWTEncodeParams): Promise<string> {
      if (params.token === undefined) {
        throw new Error("Token is undefined");
      }
      return await encode({
        token: params.token,
        secret: params.secret,
        maxAge: params.maxAge,
      });
    },
    async decode(params: JWTDecodeParams): Promise<JWT | null> {
      if (params.token === undefined) {
        return null;
      }
      return await decode({
        secret: params.secret,
        token: params.token,
      });
    },
  },
  callbacks: {
    // next-auth resolves relative callback URLs against the bare origin,
    // which would drop the base path. Keep redirects inside the blog.
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${hasBasePath(url) ? url : withBasePath(url)}`;
      }
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {
        // Malformed URL: fall through to the blog home.
      }
      return `${baseUrl}${withBasePath("/")}`;
    },
    async signIn({ user, account }) {
      if (!user.email) return false;

      const normalizedEmail = normalizeEmail(user.email);
      const existingUser = await findExistingUserByEmail(normalizedEmail);

      if (existingUser) {
        const authTypeCheck = checkUserAuthType(
          {
            auth_type: existingUser.auth_type as string,
            email: existingUser.email,
          },
          account?.provider as "google" | "credentials"
        );

        if (authTypeCheck) {
          throw new Error(authTypeCheck);
        }

        if (existingUser.account_status && existingUser.account_status !== "active") {
          throw new Error(AUTH_MESSAGES.accountDisabled);
        }

        if (
          account?.provider === "credentials" &&
          !existingUser.email_verified
        ) {
          throw new Error(AUTH_MESSAGES.unverifiedEmail);
        }

        return true;
      }

      if (!existingUser && account?.provider !== "credentials") {
        try {
          const finalUsername = await generateUniqueUsername(
            (user as CustomUser).username || normalizedEmail.split("@")[0]
          );
          const roleId = await getSubscriberRoleId();

          await db.insert(users).values({
            email: normalizedEmail,
            name: user.name,
            username: finalUsername,
            avatar: (user as CustomUser).avatar || user.image || "",
            auth_type: (user as CustomUser).auth_type,
            role_id: (user as CustomUser).role_id || roleId,
            auth_id: (user as CustomUser).id,
            email_verified: true, // OAuth providers are pre-verified
          });
          return true;
        } catch (error) {
          console.error("Error creating new user:", error);
          throw new Error(AUTH_MESSAGES.createFailed);
        }
      }

      throw new Error(AUTH_MESSAGES.accountNotFound);
    },

    async jwt({ token, user, account }) {
      if (user) {
        const databaseUser = user.email
          ? await getUserWithPermissions(user.email)
          : undefined;
        if (!databaseUser?.auth_id) {
          throw new Error("Account not found");
        }
        return {
          ...token,
          id: databaseUser.auth_id,
          role_id: databaseUser.role_id,
          permissions: databaseUser.permissions,
          auth_type: databaseUser.auth_type,
        };
      }
      return token;
    },

    async session({ session, token }) {
      return {
        ...session,
        user: {
          ...session.user,
          id: token.id,
          role_id: token.role_id,
          permissions: token.permissions as TPermissions[],
          auth_type: token.auth_type,
        },
      };
    },
  },
};

const getSession = async () => await getServerSession(authOptions);

export { authOptions, getSession };
