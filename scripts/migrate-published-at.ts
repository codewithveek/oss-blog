/**
 * Turns Posts.published_at from a generated column (a copy of updated_at
 * while a post is published, so every edit moved the publish date) into a
 * normal column the app sets when a post goes live.
 *
 * Existing values are kept: they are the last time each published post was
 * saved, the best record there is of when it went out.
 *
 * Run once per database, BEFORE `pnpm db:push` (push would drop and re-add
 * the column, losing the dates):
 *
 *   pnpm db:migrate-published-at            # uses .env.local, then .env
 *   pnpm db:migrate-published-at --dry-run  # shows what it would do
 *
 * Safe to run again: every step checks the current state first, so a run
 * that stopped halfway carries on where it left off.
 */
import "./load-env";
import mysql2 from "mysql2/promise";
import { connectionUri } from "../src/db";

const TEMP = "published_at_migrated";
const dryRun = process.argv.includes("--dry-run");

type Column = { name: string; extra: string };

async function main() {
  const connection = await mysql2.createConnection({ uri: connectionUri });
  try {
    const [[{ db }]] = (await connection.query("SELECT DATABASE() AS db")) as any;
    console.log(`Database: ${db}${dryRun ? " (dry run)" : ""}`);

    const columns = async () => {
      const [rows] = (await connection.query(
        `SELECT COLUMN_NAME AS name, EXTRA AS extra FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Posts' AND COLUMN_NAME IN ('published_at', ?)`,
        [TEMP]
      )) as [Column[], unknown];
      return {
        published: rows.find((row) => row.name === "published_at"),
        temp: rows.find((row) => row.name === TEMP),
      };
    };
    const run = async (label: string, statement: string) => {
      console.log(`→ ${label}`);
      if (!dryRun) await connection.query(statement);
    };

    let state = await columns();
    const generated = (column?: Column) => !!column && /GENERATED/i.test(column.extra);

    if (state.published && !generated(state.published) && !state.temp) {
      console.log("Already migrated: published_at is a normal column. Nothing to do.");
      return;
    }

    // 1. A plain column next to the generated one.
    if (!state.temp) await run(`Add ${TEMP}`, `ALTER TABLE Posts ADD COLUMN ${TEMP} TIMESTAMP NULL`);

    // 2. Copy the dates while the generated column still exists.
    if (generated(state.published)) {
      await run("Copy publish dates", `UPDATE Posts SET ${TEMP} = published_at WHERE published_at IS NOT NULL`);
      await run("Drop the generated column", "ALTER TABLE Posts DROP COLUMN published_at");
    } else if (state.published && state.temp) {
      throw new Error(
        `Both published_at (not generated) and ${TEMP} exist. Check them by hand before going on.`
      );
    }

    // 3. Give the plain column the real name.
    await run(`Rename ${TEMP} to published_at`, `ALTER TABLE Posts RENAME COLUMN ${TEMP} TO published_at`);

    if (!dryRun) {
      state = await columns();
      const [[{ count }]] = (await connection.query(
        "SELECT COUNT(*) AS count FROM Posts WHERE status = 'published' AND published_at IS NOT NULL"
      )) as any;
      console.log(`Done. published_at is ${generated(state.published) ? "STILL generated" : "a normal column"}; ${count} published posts have a date.`);
    }
  } finally {
    await connection.end();
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error("Migration failed:", error.message);
    process.exit(1);
  }
);
