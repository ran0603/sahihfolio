// Shared settings for the e2e database and app server. Plain .mjs so both the
// db-server script (Node) and playwright.config.ts can import it.
import { tmpdir } from "node:os";
import { join } from "node:path";

export const E2E_DB = {
  user: "postgres",
  password: "postgres",
  port: 54329,
  database: "sahihfolio_e2e",
  get url() {
    return `postgresql://${this.user}:${this.password}@127.0.0.1:${this.port}/${this.database}`;
  },
};

export const E2E_DB_READY_PORT = 54330;
export const E2E_APP_PORT = 3100;
// `localhost`, not 127.0.0.1: `next dev` blocks its dev assets for other
// origins, and the page would never hydrate.
export const E2E_BASE_URL = `http://localhost:${E2E_APP_PORT}`;
export const E2E_OUTBOX_DIR = join(tmpdir(), "sahihfolio-e2e-outbox");

// Test-only accounts created by seed-e2e.ts. Sign-in is by magic link, so
// they have no passwords.
export const E2E_USERS = {
  admin: { email: "e2e-admin@example.test", name: "E2E Admin", role: "admin" },
  editor: {
    email: "e2e-editor@example.test",
    name: "E2E Editor",
    role: "editor",
  },
  viewer: {
    email: "e2e-viewer@example.test",
    name: "E2E Viewer",
    role: "viewer",
  },
};
