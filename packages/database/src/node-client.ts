import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Node-only client (seed scripts, one-off jobs). Uses postgres.js over TCP so
// interactive transactions work against any Postgres, Neon included.
// Don't import this from the web app: it does not run on Cloudflare Workers.

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

export const client = postgres(connectionString, { max: 1 });
export const db = drizzle(client, { schema });
