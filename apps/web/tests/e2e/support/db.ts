import postgres from "postgres";
import { E2E_DB } from "./env.mjs";

// Direct access to the throwaway e2e database, for assertions the UI can't
// show (audit rows, versions, seed coverage). Never points anywhere else.
const url = process.env.E2E_DATABASE_URL ?? E2E_DB.url;
if (!["127.0.0.1", "localhost", "::1"].includes(new URL(url).hostname)) {
  throw new Error("e2e db helper only connects to a local database");
}

export const sql = postgres(url, { max: 2, ssl: false, onnotice: () => {} });
