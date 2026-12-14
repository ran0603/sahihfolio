// Disposable Postgres for the e2e suite. Started by Playwright as the first
// `webServer` (see playwright.config.ts), before the Next.js dev server.
//
// - Locally: starts a throwaway Postgres 18 from the `embedded-postgres`
//   devDependency in a temp folder. Nothing is installed system-wide.
// - In CI: set E2E_DATABASE_URL to the job's Postgres service instead.
//
// Then: applies every migration (`pnpm db:migrate`), runs the real seed
// scripts (`db:seed`, `db:seed:providers`) and adds e2e fixtures
// (seed-e2e.ts). It answers on E2E_DB_READY_PORT once ready, so Playwright
// knows when to start the app.
//
// Safety: it refuses any database that isn't on localhost.

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { E2E_DB, E2E_DB_READY_PORT } from "./env.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(here, "../../..");
const repoRoot = resolve(webRoot, "../..");

function assertLocal(url) {
  const host = new URL(url).hostname;
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
    throw new Error(
      `Refusing to run e2e against a non-local database (${host}). ` +
        "The suite writes data; point E2E_DATABASE_URL at a throwaway Postgres.",
    );
  }
}

function run(label, command, args, cwd, env) {
  console.log(`[e2e-db] ${label}`);
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(`[e2e-db] ${label} failed (exit ${result.status})`);
  }
}

let pg;
let dataDir;
const databaseUrl = process.env.E2E_DATABASE_URL ?? E2E_DB.url;
assertLocal(databaseUrl);

async function startEmbedded() {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  dataDir = mkdtempSync(join(tmpdir(), "sahihfolio-e2e-pg-"));
  pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: E2E_DB.user,
    password: E2E_DB.password,
    port: E2E_DB.port,
    persistent: false,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase(E2E_DB.database);
}

async function stop() {
  try {
    if (pg) await pg.stop();
  } finally {
    if (dataDir) rmSync(dataDir, { recursive: true, force: true });
  }
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    stop().finally(() => process.exit(0));
  });
}

try {
  if (!process.env.E2E_DATABASE_URL) await startEmbedded();

  // PGSSLMODE: the repo's root .env sets PGSSLMODE=require (for Neon). The
  // `pg` driver drizzle-kit uses honours it even with a connection string,
  // and local Postgres has no TLS.
  const env = { DATABASE_URL: databaseUrl, PGSSLMODE: "disable" };
  run("migrate", "pnpm", ["db:migrate"], repoRoot, env);
  run("seed countries", "pnpm", ["db:seed"], repoRoot, env);
  run("seed providers", "pnpm", ["db:seed:providers"], repoRoot, env);
  run(
    "seed e2e fixtures",
    "pnpm",
    ["exec", "tsx", "apps/web/tests/e2e/support/seed-e2e.ts"],
    repoRoot,
    env,
  );

  createServer((_req, res) => {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ready");
  }).listen(E2E_DB_READY_PORT, "127.0.0.1", () => {
    console.log(`[e2e-db] ready on ${databaseUrl}`);
  });
} catch (error) {
  console.error(error);
  await stop();
  process.exit(1);
}
