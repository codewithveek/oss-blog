// Same env precedence as Next.js (.env.local first), so migrations hit the app database.
import "./scripts/load-env";
import { defineConfig } from "drizzle-kit";
import { connectionUri } from "./src/db";
export default defineConfig({
  schema: ["./src/db/schemas/*.sql.ts"],
  dialect: "mysql",
  out: "./src/db/drizzle",
  dbCredentials: {
    url: connectionUri,
  },
});
