// Epic 6: Launch readiness (Issues 25–27).

import AxeBuilder from "@axe-core/playwright";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Page } from "@playwright/test";
import { test, expect } from "./support/fixtures";
import { completeFinderWithKeyboard, runFinderApi } from "./support/finder";
import { UNSUPPORTED_CLAIMS } from "./support/admin";

const repo = resolve(__dirname, "../../../..");
const read = (p: string) => readFileSync(join(repo, p), "utf8");
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const STATIC_PAGES = [
  "/",
  "/find",
  "/methodology",
  "/disclosures",
  "/screening-report",
];
const REPORT = "/screening-report/aapl-aaoifi-2026-10";

async function coreFlowPages(request: Parameters<typeof runFinderApi>[0]) {
  const res = await runFinderApi(request, { countryCode: "GB" });
  return [...STATIC_PAGES, `/results/${res.resultId}`, REPORT];
}

async function axeViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return axe.violations.map(
    (v) => `${page.url()} ${v.id}: ${v.help} (${v.nodes.length})`,
  );
}

test.describe("Issue 25 — Add accessibility and mobile QA", () => {
  test("#25 Core flows meet WCAG 2.2 AA.", async ({ page, request }) => {
    const violations: string[] = [];
    for (const path of await coreFlowPages(request)) {
      await page.goto(path);
      violations.push(...(await axeViolations(page)));
    }
    // Each step of the finder, not just its first screen.
    await completeFinderWithKeyboard(page, "Malaysia");
    violations.push(...(await axeViolations(page)));
    await page.goto("/admin/sign-in");
    violations.push(...(await axeViolations(page)));
    expect(violations).toEqual([]);
  });

  test("#25 No critical mobile layout defects.", async ({ page, request }) => {
    const defects: string[] = [];
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 740 });
      for (const path of await coreFlowPages(request)) {
        await page.goto(path);
        const found = await page.evaluate(() => {
          const out: string[] = [];
          const doc = document.documentElement;
          if (doc.scrollWidth > doc.clientWidth + 1)
            out.push(
              `page scrolls sideways by ${doc.scrollWidth - doc.clientWidth}px`,
            );
          // Visible controls must not be clipped off-screen or too small to tap.
          for (const el of document.querySelectorAll<HTMLElement>(
            "a, button, input, select, textarea",
          )) {
            const r = el.getBoundingClientRect();
            if (
              !r.width ||
              !r.height ||
              getComputedStyle(el).visibility === "hidden"
            )
              continue;
            if (
              el.closest(
                ".vh, [hidden], details:not([open]), [aria-hidden='true']",
              )
            )
              continue;
            // A visually hidden radio/checkbox inside its label: the label is the target.
            if (
              el instanceof HTMLInputElement &&
              /radio|checkbox/.test(el.type) &&
              el.closest("label")
            )
              continue;
            // Fully off-canvas elements are closed drawers, not cut-off controls.
            if (r.left >= doc.clientWidth) continue;
            // Inside a sideways-scrolling region (tables, chip rows) is fine.
            let scroller = el.parentElement;
            while (
              scroller &&
              !/(auto|scroll)/.test(getComputedStyle(scroller).overflowX)
            )
              scroller = scroller.parentElement;
            if (scroller && scroller !== doc && scroller !== document.body)
              continue;
            if (r.right > doc.clientWidth + 1)
              out.push(
                `${el.tagName} "${el.textContent?.trim().slice(0, 30)}" is cut off`,
              );
            if (Math.max(r.width, r.height) < 24 && el.tagName !== "A")
              out.push(
                `${el.tagName} "${el.textContent?.trim().slice(0, 30)}" is under 24px`,
              );
          }
          return out;
        });
        defects.push(...found.map((d) => `${width}px ${path}: ${d}`));
      }
    }
    expect(defects).toEqual([]);
  });

  test("#25 Forms are usable without a mouse.", async ({ page, inbox }) => {
    test.fail(
      true,
      "BUG: /find's handleSubmit reads data.output.matches / data.publicId, but /api/find-options returns {resultId, matches:{matches,exclusions}} — it throws and never reaches /results (app/(site)/find/page.tsx).",
    );
    // Finder, keyboard only.
    await completeFinderWithKeyboard(page, "Malaysia");
    await page.locator('[data-act="next"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/results\//, { timeout: 30_000 });

    // Save-result form: Tab into it, type, Space on the checkbox, Enter.
    const email = page.getByLabel("Email address");
    await email.focus();
    await page.keyboard.type(inbox);
    await page.keyboard.press("Tab");
    const consent = page
      .getByRole("complementary", { name: "Save and share" })
      .getByRole("checkbox");
    await expect(consent).toBeFocused();
    await page.keyboard.press("Space");
    await expect(consent).toBeChecked();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(
      page
        .getByRole("complementary", { name: "Save and share" })
        .getByRole("status"),
    ).toBeVisible();

    // Every focusable element on core pages shows a focus indicator.
    for (const path of STATIC_PAGES) {
      await page.goto(path);
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        const visible = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return true;
          const s = getComputedStyle(el);
          return (
            (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) ||
            s.boxShadow !== "none"
          );
        });
        expect(visible, `${path}: focus indicator on tab stop ${i + 1}`).toBe(
          true,
        );
      }
    }
  });
});

test.describe("Issue 26 — Write product documentation", () => {
  test("#26 A new developer can run the project from the README.", async () => {
    test.fail(
      true,
      "BUG: .env.example lacks BETTER_AUTH_SECRET, BETTER_AUTH_URL and other variables the app needs to start.",
    );
    const readme = read("README.md");
    // Every script the README tells you to run exists.
    const pkg = JSON.parse(read("package.json"));
    for (const [, script] of readme.matchAll(/`pnpm ([a-z:]+)`/g)) {
      if (["install", "exec", "dlx"].includes(script)) continue;
      expect(pkg.scripts, `root script "${script}"`).toHaveProperty(script);
    }
    // Every env var the app reads is in .env.example.
    const example = read(".env.example");
    for (const name of [
      "DATABASE_URL",
      "BETTER_AUTH_SECRET",
      "BETTER_AUTH_URL",
      "RESEND_API_KEY",
      "EMAIL_FROM",
      "NEXT_PUBLIC_APP_URL",
    ]) {
      expect(example, `.env.example documents ${name}`).toContain(`${name}=`);
    }
    const node = pkg.engines?.node as string | undefined;
    if (node)
      expect(readme, "README states the Node version").toContain(
        node.replace(/[^\d.]/g, "").split(".")[0],
      );
  });

  test("#26 Deployment and content-review steps are reproducible.", async () => {
    const readme = read("README.md");
    const web = JSON.parse(read("apps/web/package.json"));
    expect(readme).toMatch(/## Deployment/);
    for (const [, script] of readme.matchAll(
      /pnpm --filter @sahihfolio\/web ([a-z:]+)/g,
    )) {
      expect(web.scripts, `apps/web script "${script}"`).toHaveProperty(script);
    }
    for (const workflow of readme.matchAll(
      /\.github\/workflows\/([\w-]+\.yml)/g,
    )) {
      expect(
        existsSync(join(repo, ".github/workflows", workflow[1])),
        workflow[1],
      ).toBe(true);
    }
    expect(readme).toMatch(/## Content-Review Workflow/);
    for (const [, path] of readme.matchAll(/\(`(\/admin\/[\w-]+)`\)/g)) {
      expect(
        existsSync(
          join(
            repo,
            "apps/web/app/admin/(dashboard)",
            path.replace("/admin/", ""),
          ),
        ),
        path,
      ).toBe(true);
    }
    // The env vars named for notifications exist in .env.example.
    const example = read(".env.example");
    for (const [, name] of readme.matchAll(/`([A-Z][A-Z_]+)`/g)) {
      if (/_(KEY|FROM|EMAIL|URL|SECRET)$/.test(name))
        expect(example, name).toContain(`${name}=`);
    }
  });

  test("#26 Documentation reflects the actual monorepo structure.", async () => {
    const readme = read("README.md");
    const tree = readme.slice(
      readme.indexOf("sahihfolio/\n"),
      readme.indexOf("```", readme.indexOf("sahihfolio/\n")),
    );
    const stack: string[] = [];
    for (const line of tree.split("\n").slice(1)) {
      const m = line.match(/^([│ ]*)[├└]─ ([^\s#]+)/);
      if (!m) continue;
      const depth = m[1].length / 3;
      stack.length = depth;
      stack.push(m[2].replace(/\/$/, ""));
      expect(
        existsSync(join(repo, ...stack)),
        `README tree lists ${stack.join("/")}`,
      ).toBe(true);
    }
    // ...and every workspace that exists is documented.
    for (const dir of ["apps", "packages"]) {
      for (const name of readdirSync(join(repo, dir))) {
        if (existsSync(join(repo, dir, name, "package.json")))
          expect(tree, `${dir}/${name} is in the README tree`).toContain(
            `${name}/`,
          );
      }
    }
  });
});

test.describe("Issue 27 — Prepare MVP launch checklist", () => {
  test("#27 All P0 issues are closed.", async ({ request }) => {
    test.fail(
      true,
      "BUG: launch-checklist.md lists open blockers P0-1 to P0-6 (database driver not deployed, unreviewed providers, unsourced countries, finder crash, multi-country matching, public drafts).",
    );
    const token = process.env.GITHUB_TOKEN;
    // The checklist is the record: each "### P0-n" blocker must be marked closed.
    const checklist = read("docs/product/launch-checklist.md");
    const openP0 = [...checklist.matchAll(/^### (P0-\d+[^\n]*)$/gm)]
      .map((m) => m[1])
      .filter((h) => !/✅|closed|resolved/i.test(h));
    expect(openP0, "open P0 blockers in launch-checklist.md").toEqual([]);

    test.skip(
      !token,
      "Set GITHUB_TOKEN to also check GitHub for open P0 issues.",
    );
    const repoName = process.env.GITHUB_REPOSITORY ?? "ran0603/sahihfolio";
    const res = await request.get(
      `https://api.github.com/repos/${repoName}/issues?state=open&labels=P0`,
      {
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/vnd.github+json",
        },
      },
    );
    expect(res.ok()).toBe(true);
    expect((await res.json()).map((i: { title: string }) => i.title)).toEqual(
      [],
    );
  });

  test("#27 Core user flow works in production.", async ({ playwright }) => {
    const prod = process.env.E2E_PRODUCTION_URL;
    test.skip(
      !prod,
      "Set E2E_PRODUCTION_URL to smoke-test production (read-only, no emails sent).",
    );
    const api = await playwright.request.newContext({ baseURL: prod });
    for (const path of [
      "/",
      "/find",
      "/methodology",
      "/disclosures",
      "/screening-report",
      REPORT,
    ]) {
      const res = await api.get(path, { timeout: 15_000 });
      expect(res.status(), path).toBe(200);
    }
    // One finder run (creates an anonymous result snapshot only).
    const res = await api.post("/api/find-options", {
      data: {
        countryCode: "GB",
        investorType: "beginner",
        productInterest: "all",
      },
      timeout: 15_000,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.matches.matches.length).toBeGreaterThan(0);
    expect((await api.get(`/results/${body.resultId}`)).status()).toBe(200);
    await api.dispose();
  });

  test("#27 Legal, editorial, and accessibility checks pass.", async ({
    page,
    request,
  }) => {
    const problems: string[] = [];
    for (const path of await coreFlowPages(request)) {
      await page.goto(path);
      const text = await page.locator("body").innerText();
      // Legal: every page links the disclosures and says it isn't advice.
      if (!(await page.locator('footer a[href="/disclosures"]').count()))
        problems.push(`${path}: no disclosures link`);
      // Editorial: no unsupported claims.
      const claim = text.match(UNSUPPORTED_CLAIMS);
      if (claim) problems.push(`${path}: unsupported claim "${claim[0]}"`);
      // Accessibility.
      problems.push(...(await axeViolations(page)));
    }
    await page.goto("/disclosures");
    await expect(
      page.getByRole("heading", { name: "Not advice" }),
    ).toBeVisible();
    expect(problems).toEqual([]);
  });
});
