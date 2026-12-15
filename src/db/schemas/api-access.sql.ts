import { index, json, mysqlEnum, mysqlTable, timestamp, varchar } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";
import { created_at, id } from "../schema-helper";
import { users } from "./users.sql";

/**
 * Keys that let AI apps and scripts act on the blog for a user: personal
 * tokens created in the dashboard, and the access and refresh tokens issued
 * to apps connected with OAuth. Only a SHA-256 hash of each token is kept.
 */
export const apiTokens = mysqlTable(
  "ApiTokens",
  {
    id,
    /** The user's auth_id, like posts.author_id. */
    user_id: varchar("user_id", { length: 100 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    token_hash: varchar("token_hash", { length: 64 }).notNull().unique(),
    /** The first characters of the token, shown so people can tell keys apart. */
    prefix: varchar("prefix", { length: 16 }).notNull(),
    /** Space-separated, e.g. "read write". */
    scopes: varchar("scopes", { length: 100 }).notNull(),
    kind: mysqlEnum("kind", ["personal", "oauth_access", "oauth_refresh"]).notNull(),
    client_id: varchar("client_id", { length: 64 }),
    expires_at: timestamp("expires_at"),
    last_used_at: timestamp("last_used_at"),
    revoked_at: timestamp("revoked_at"),
    created_at,
  },
  (table) => ({
    idxUser: index("api_tokens_idx_user").on(table.user_id),
    idxClient: index("api_tokens_idx_client").on(table.client_id),
  })
);

/** Apps that registered themselves for OAuth (dynamic client registration). */
export const oauthClients = mysqlTable("OAuthClients", {
  id,
  client_id: varchar("client_id", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  client_uri: varchar("client_uri", { length: 500 }),
  redirect_uris: json("redirect_uris").$type<string[]>().notNull(),
  created_at,
});

/** One-time authorization codes, exchanged for tokens within minutes. */
export const oauthCodes = mysqlTable("OAuthCodes", {
  id,
  code_hash: varchar("code_hash", { length: 64 }).notNull().unique(),
  client_id: varchar("client_id", { length: 64 }).notNull(),
  user_id: varchar("user_id", { length: 100 }).notNull(),
  redirect_uri: varchar("redirect_uri", { length: 500 }).notNull(),
  code_challenge: varchar("code_challenge", { length: 128 }).notNull(),
  scopes: varchar("scopes", { length: 100 }).notNull(),
  resource: varchar("resource", { length: 500 }),
  expires_at: timestamp("expires_at").notNull(),
  used_at: timestamp("used_at"),
  created_at,
});

export const apiTokensRelations = relations(apiTokens, ({ one }) => ({
  user: one(users, { fields: [apiTokens.user_id], references: [users.auth_id] }),
  client: one(oauthClients, { fields: [apiTokens.client_id], references: [oauthClients.client_id] }),
}));
