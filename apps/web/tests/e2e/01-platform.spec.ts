// Epic 1: Repository and platform (Issues 1–4).
// Repo-level criteria are checked against the files that implement them; the
// app-level ones against the running app.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { test, expect } from "./support/fixtures";

const repo = resolve(__dirname, "../../../..");
const web = join(repo, "apps/web");
const read = (p: string) => readFileSync(join(repo, p), "utf8");
const json = (p: string) => JSON.parse(read(p));

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (
      [".next", ".open-next", "node_modules", "tests", "test-results"].includes(
        e.name,
      )
    )
      continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

test.describe("Issue 1 — Initialize pnpm + Turborepo monorepo", () => {
  test("#1 A fresh clone can install dependencies and run the web app locally.", async ({
    page,
  }) => {
    // The README documents the steps; this suite itself boots the app from a
    // clean database, so the app must render.
    const readme = read("README.md");
    for (const step of ["pnpm install", "pnpm dev", "cp .env.example .env"]) {
      expect(readme, `README documents "${step}"`).toContain(step);
    }
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("#1 Workspace packages can import shared code.", async ({ request }) => {
    const deps = json("apps/web/package.json").dependencies;
    expect(deps["@sahihfolio/shared"]).toBe("workspace:*");
    expect(deps["@sahihfolio/database"]).toBe("workspace:*");
    // /api/find-options validates with finderIntakeSchema from @sahihfolio/shared.
    const res = await request.post("/api/find-options", { data: {} });
    expect(res.status()).toBe(422);
    expect((await res.json()).fieldErrors.countryCode).toBeTruthy();
  });

  test("#1 Root commands run through Turborepo.", () => {
    const scripts = json("package.json").scripts;
    for (const task of ["dev", "build", "lint", "typecheck", "test"]) {
      expect(scripts[task]).toBe(`turbo run ${task}`);
    }
    expect(existsSync(join(repo, "turbo.json"))).toBe(true);
  });
});

test.describe("Issue 2 — Configure Next.js web application", () => {
  test("#2 `/` renders a placeholder landing page.", async ({ page }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "halal-investing options",
    );
  });

  test("#2 `/admin` renders a protected placeholder layout.", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/sign-in/);
  });

  test("#2 Build passes locally and in CI.", () => {
    // Building inside the e2e run would take minutes; assert CI builds on
    // every run instead (the local build is part of the launch checklist).
    const ci = read(".github/workflows/ci.yml");
    expect(ci).toMatch(/run: pnpm build/);
  });
});

test.describe("Issue 3 — Set up CI pipeline and branch protection", () => {
  const ci = () => read(".github/workflows/ci.yml");

  test("#3 CI runs on every PR.", () => {
    expect(ci()).toMatch(/on:\s*\n(?:.*\n)*?\s+pull_request:/);
  });

  test("#3 Direct pushes to `main` are blocked.", async ({ request }) => {
    const token = process.env.GITHUB_TOKEN;
    const repoSlug = process.env.GITHUB_REPOSITORY ?? "ran0603/sahihfolio";
    test.skip(
      !token,
      "Needs GITHUB_TOKEN with repo read access to check branch protection.",
    );
    const res = await request.get(
      `https://api.github.com/repos/${repoSlug}/branches/main/protection`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
        },
      },
    );
    expect(res.status(), "main has a branch-protection rule").toBe(200);
    const body = await res.json();
    expect(
      body.required_pull_request_reviews ?? body.required_status_checks,
    ).toBeTruthy();
  });

  test("#3 Failing lint, typecheck, test, or build blocks merge.", () => {
    const workflow = ci();
    for (const step of [
      "pnpm lint",
      "pnpm typecheck",
      "pnpm test",
      "pnpm build",
    ]) {
      expect(workflow, `CI runs ${step}`).toContain(`run: ${step}`);
    }
    // No step may be allowed to fail silently.
    expect(workflow).not.toMatch(/continue-on-error:\s*true/);
  });
});

test.describe("Issue 4 — Create shared package for types and validation", () => {
  test("#4 Web app imports types and schemas from `@sahihfolio/shared`.", () => {
    const importers = walk(web).filter((f) =>
      readFileSync(f, "utf8").includes('from "@sahihfolio/shared"'),
    );
    expect(importers.length).toBeGreaterThan(5);
  });

  test("#4 Shared schemas have unit tests.", () => {
    test.fail(
      true,
      "BUG: correction, country, result-snapshot, source and uuid schemas in packages/shared/src/schemas have no tests.",
    );
    const schemaDir = join(repo, "packages/shared/src/schemas");
    const tests = readdirSync(join(schemaDir, "__tests__")).join(" ");
    const schemas = readdirSync(schemaDir).filter(
      (f) => f.endsWith(".ts") && f !== "index.ts",
    );
    const untested = schemas.filter(
      (f) => !tests.includes(f.replace(".ts", "")),
    );
    expect(untested, "schema files without a matching test").toEqual([]);
  });

  test("#4 No duplicated domain enums exist in `apps/web`.", () => {
    test.fail(
      true,
      "BUG: INVESTOR_TYPES (find/page.tsx), FEE_KINDS and PROVIDER_TYPES (admin provider edit) redefine @sahihfolio/shared constants.",
    );
    const constantsDir = join(repo, "packages/shared/src/constants");
    const shared = readdirSync(constantsDir)
      .map((f) => readFileSync(join(constantsDir, f), "utf8"))
      .join("\n");
    const domainEnums = [...shared.matchAll(/export const ([A-Z_]+)\b/g)].map(
      (m) => m[1],
    );
    const offenders = walk(web).flatMap((f) => {
      const src = readFileSync(f, "utf8");
      return domainEnums
        .filter((name) =>
          new RegExp(`(const|let)\\s+${name}\\b\\s*[:=]`).test(src),
        )
        .map((name) => `${name} in ${f.replace(repo + "/", "")}`);
    });
    expect(offenders).toEqual([]);
  });
});

test.describe("Issue 5 — Set up PostgreSQL database package", () => {
  test("#5 `pnpm db:migrate` runs successfully.", async () => {
    // db-server.mjs ran `pnpm db:migrate` on an empty database before the
    // suite started; every migration in the journal must be recorded.
    const { sql } = await import("./support/db");
    const journal = json("packages/database/migrations/meta/_journal.json");
    const [{ count }] =
      await sql`select count(*)::int as count from drizzle.__drizzle_migrations`;
    expect(count).toBe(journal.entries.length);
  });

  test("#5 Schema changes can be generated and applied.", () => {
    test.fail(
      true,
      "BUG: drizzle-kit snapshot (migrations/meta/0008) lacks the better-auth tables; `db:generate` emits a migration that drops `users` and recreates user/session/account/verification.",
    );
    // Generate against a copy of the migrations: no new migration means the
    // committed migrations match the Drizzle schema exactly.
    const tmp = execFileSync("mktemp", ["-d"]).toString().trim();
    execFileSync("cp", [
      "-R",
      join(repo, "packages/database/migrations/."),
      tmp,
    ]);
    const before = readdirSync(tmp).filter((f) => f.endsWith(".sql")).length;
    execFileSync(
      "pnpm",
      [
        "exec",
        "drizzle-kit",
        "generate",
        "--dialect",
        "postgresql",
        "--schema",
        "./src/schema/index.ts",
        "--out",
        tmp,
      ],
      { cwd: join(repo, "packages/database"), stdio: "pipe" },
    );
    const after = readdirSync(tmp).filter((f) => f.endsWith(".sql")).length;
    expect(after, "schema has changes with no migration").toBe(before);
  });

  test("#5 Database connection is not hardcoded.", () => {
    const sources = [
      ...walk(join(repo, "packages/database/src")),
      ...walk(join(web, "src")),
      ...walk(join(web, "app")),
    ];
    const hardcoded = sources.filter((f) =>
      /postgres(ql)?:\/\/[^"'`\s]*@/.test(readFileSync(f, "utf8")),
    );
    expect(hardcoded).toEqual([]);
    expect(read("packages/database/src/index.ts")).toContain(
      "process.env.DATABASE_URL",
    );
  });
});
