/**
 * Loads environment files with the same precedence as Next.js (.env.local
 * over .env), so scripts and drizzle-kit talk to the same database as the
 * running app. Import it before anything that reads process.env.
 *
 * Some tools (drizzle-kit, `dotenv/config`) preload .env before this runs.
 * A value that still equals the .env value is treated as preloaded and
 * replaced by .env.local's; anything else was set in the shell and wins.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { parse } from "dotenv";

const root = process.cwd();
const readEnvFile = (name: string) => {
  const file = path.join(root, name);
  return existsSync(file) ? parse(readFileSync(file)) : {};
};

const base = readEnvFile(".env");
const local = readEnvFile(".env.local");
for (const [key, value] of Object.entries(local)) {
  if (process.env[key] === undefined || process.env[key] === base[key]) {
    process.env[key] = value;
  }
}

loadEnvConfig(root, process.env.NODE_ENV !== "production");
