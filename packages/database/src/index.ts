import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeonHttp } from "drizzle-orm/neon-http";
import {
  drizzle as drizzlePostgres,
  type PostgresJsDatabase,
} from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL!;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

type Database = PostgresJsDatabase<typeof schema>;

// Neon (production): Neon's HTTP driver. Each query is a single fetch, so it
// runs on Cloudflare Workers and a module-level client is safe to share
// across requests. postgres.js can't be used there: its TLS upgrade relies
// on Node `tls` options the Workers runtime doesn't implement, so every query
// hung until CONNECT_TIMEOUT and DB-backed routes returned 500 after ~30s.
//
// The HTTP driver does not support interactive `db.transaction()`. The app
// doesn't use it, and better-auth's Drizzle adapter only does for MySQL.
// Node scripts that need transactions use `./node-client` instead.
//
// Anything else (local Postgres, CI): postgres.js over TCP.
//
// Both expose the same Drizzle query builder. `db` is typed as the
// postgres-js flavour so call sites don't change.
function isNeon(url: string): boolean {
  try {
    return new URL(url).hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

export const db: Database = isNeon(connectionString)
  ? (drizzleNeonHttp({
      client: neon(connectionString),
      schema,
    }) as unknown as Database)
  : drizzlePostgres(postgres(connectionString, { max: 10 }), { schema });

export * from "./schema";
export { schema };
