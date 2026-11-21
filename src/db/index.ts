import { drizzle } from "drizzle-orm/mysql2";
import mysql2 from "mysql2/promise";
import * as schema from "./schemas";
import isEmpty from "just-is-empty";
import "dotenv/config";
const {
  DB_NAME,
  DB_PORT,
  DB_USER_NAME,
  DB_USER_PASS,
  DB_SSL_CONFIG,
  DB_HOST,
  DATABASE_URL,
} = process.env;
export const dbDetails = {
  DB_NAME,
  DB_PORT,
  DB_USER_NAME,
  DB_SSL_CONFIG,
  DB_USER_PASS,
  DB_HOST,
};

export const connectionUri = isEmpty(DATABASE_URL)
  ? `mysql://${DB_USER_NAME}:${DB_USER_PASS}@${DB_HOST}:${DB_PORT}/${DB_NAME}?ssl=${DB_SSL_CONFIG}`
  : (`${DATABASE_URL}?ssl={"rejectUnauthorized":true}` as string);
// Serverless MySQL (TiDB Cloud) drops idle connections. Keep-alive and an
// idle timeout below the server's retire them first, so a quiet period
// doesn't make the next query fail with ECONNRESET.
const poolConnection = mysql2.createPool({
  uri: connectionUri,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10_000,
  idleTimeout: 60_000,
  maxIdle: 2,
  connectionLimit: 10,
});
export const db = drizzle(poolConnection, { mode: "planetscale", schema });
