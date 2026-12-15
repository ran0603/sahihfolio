// Epic 5: Shariah screening report (Issues 19–24).

import AxeBuilder from "@axe-core/playwright";
import { test, expect, waitForEmail } from "./support/fixtures";
import { sql } from "./support/db";
import {
  calculateAaoifiAlignedRatios,
  deriveResult,
} from "../../../../packages/shared/src/screening/calculate";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PUBLISHED = "aapl-aaoifi-2026-10";
const DRAFT = "e2e-draft-report";
const REPORT_URL = `/screening-report/${PUBLISHED}`;

async function reportRow(publicId: string) {
  const [row] =
    await sql`select * from screening_reports where public_id = ${publicId}`;
  return row;
}

test.describe("Issue 19 — Implement screening-report data model", () => {
  test("#19 A report belongs to one security and one methodology.", async () => {
    const cols = await sql`
      select column_name, is_nullable from information_schema.columns
      where table_name = 'screening_reports' and column_name in ('security_id', 'methodology_id')`;
    expect(cols).toHaveLength(2);
    for (const c of cols) expect(c.is_nullable, c.column_name).toBe("NO");

    // Both are foreign keys to a single row (not arrays or join tables).
    const fks = await sql`
      select kcu.column_name, ccu.table_name as target
      from information_schema.table_constraints tc
      join information_schema.key_column_usage kcu using (constraint_name)
      join information_schema.constraint_column_usage ccu using (constraint_name)
      where tc.table_name = 'screening_reports' and tc.constraint_type = 'FOREIGN KEY'`;
    const targets = Object.fromEntries(
      fks.map((f) => [f.column_name, f.target]),
    );
    expect(targets.security_id).toBe("securities");
    expect(targets.methodology_id).toBe("screening_methodologies");
  });

  test("#19 Published reports are versioned rather than overwritten.", async () => {
    const report = await reportRow(PUBLISHED);
    const versions = await sql`
      select version, snapshot from screening_report_versions where report_id = ${report.id}`;
    expect(versions.length).toBeGreaterThan(0);
    expect(versions.map((v) => v.version)).toContain(report.version);

    // Version rows can't be changed or deleted afterwards.
    await expect(
      sql`update screening_report_versions set version = version where report_id = ${report.id}`,
    ).rejects.toThrow(/immutable/);
    await expect(
      sql`delete from screening_report_versions where report_id = ${report.id}`,
    ).rejects.toThrow(/immutable/);
  });

  test("#19 A report cannot be published without reviewer and review date.", async () => {
    const draft = await reportRow(DRAFT);
    await expect(
      sql`update screening_reports set status = 'published', reviewed_by = null, reviewed_at = null
          where id = ${draft.id}`,
    ).rejects.toThrow(/reports_published_requires_review/);
    expect((await reportRow(DRAFT)).status).toBe("draft");
  });
});

test.describe("Issue 20 — Build screening-ratio calculation module", () => {
  const input = {
    totalRevenue: 391_035,
    nonPermissibleRevenue: 3_900,
    interestBearingDebt: 101_304,
    interestBearingSecurities: 91_479,
    denominator: 3_400_000,
    denominatorLabel: "market_cap" as const,
  };

  test("#20 Calculations are deterministic.", async () => {
    const runs = Array.from({ length: 20 }, () =>
      JSON.stringify(calculateAaoifiAlignedRatios({ ...input })),
    );
    expect(new Set(runs).size).toBe(1);
    // And the stored report agrees with a fresh calculation from its inputs.
    const report = await reportRow(PUBLISHED);
    if (report.ratio_inputs) {
      const fresh = calculateAaoifiAlignedRatios(report.ratio_inputs);
      const stored = report.financial_ratios as {
        key: string;
        value: number;
      }[];
      for (const r of fresh) {
        const match = stored.find((s) => s.key === r.key);
        if (match) expect(match.value, r.key).toBeCloseTo(r.value as number, 2);
      }
    }
  });

  test("#20 Each displayed ratio includes its formula and inputs.", async ({
    page,
  }) => {
    await page.goto(REPORT_URL);
    const ratios = page
      .locator("details.wk")
      .filter({ has: page.locator(".f") });
    expect(await ratios.count()).toBeGreaterThanOrEqual(3);
    for (const ratio of await ratios.all()) {
      await ratio.locator("summary").click();
      await expect(ratio.locator(".f")).toContainText(/\/.+[x*×] 100/);
      expect(
        await ratio.locator("dd").count(),
        "inputs are listed",
      ).toBeGreaterThanOrEqual(3);
    }
  });

  test("#20 Invalid input does not produce a misleading pass/fail result.", async () => {
    const cases = [
      { ...input, totalRevenue: 0 },
      { ...input, totalRevenue: undefined },
      { ...input, denominator: -1 },
      { ...input, denominatorLabel: undefined },
      { ...input, nonPermissibleRevenue: Number.NaN },
    ];
    for (const bad of cases) {
      const ratios = calculateAaoifiAlignedRatios(bad as never);
      expect(deriveResult(ratios), JSON.stringify(bad)).toBe(
        "insufficient_data",
      );
      expect(ratios.some((r) => r.status === "insufficient_data")).toBe(true);
    }
  });
});

test.describe("Issue 21 — Build screening-report admin workflow", () => {
  test("#21 Admin cannot publish an incomplete report.", async ({
    page,
    signInAs,
  }) => {
    await signInAs("admin");
    // Make the draft incomplete: no sources.
    const draft = await reportRow(DRAFT);
    await sql`update screening_reports set sources = '[]'::jsonb where id = ${draft.id}`;
    try {
      await page.goto(`/admin/screening-reports/${draft.id}?step=review`);
      const publish = page.getByRole("button", {
        name: "Publish",
        exact: true,
      });
      if (await publish.count()) await expect(publish).toBeDisabled();
      expect((await reportRow(DRAFT)).status).toBe("draft");
    } finally {
      await sql`update screening_reports set sources = ${sql.json(draft.sources)} where id = ${draft.id}`;
    }
  });

  test("#21 Publishing creates a new immutable version.", async ({
    page,
    signInAs,
  }) => {
    test.fail(
      true,
      "BUG: no admin UI publishes a report (ReviewStep's Publish button is unwired and unused), and publishReport never writes a screening_report_versions row.",
    );
    await signInAs("admin");
    const draft = await reportRow(DRAFT);
    await page.goto(`/admin/screening-reports/${draft.id}?step=review`);
    const publish = page.getByRole("button", { name: "Publish", exact: true });
    await expect(
      publish,
      "admin can publish a complete, reviewed draft",
    ).toBeEnabled();
    await publish.click();
    await expect
      .poll(async () => (await reportRow(DRAFT)).status)
      .toBe("published");
    const [version] = await sql`
      select * from screening_report_versions where report_id = ${draft.id} and version = ${draft.version}`;
    expect(version, "a version row was written").toBeTruthy();
  });

  test("#21 Admin can preview the exact public report.", async ({
    page,
    signInAs,
  }) => {
    test.fail(
      true,
      "BUG: /admin/screening-reports/[id]/preview renders its own ratio table (no formula column) instead of the public report component.",
    );
    await signInAs("editor");
    const report = await reportRow(PUBLISHED);
    await page.goto(`/admin/screening-reports/${report.id}/preview`);
    const adminRatios = await page.locator("table").last().innerText();
    const adminTitle = await page
      .getByRole("heading", { level: 1 })
      .innerText();
    await page.goto(REPORT_URL);
    expect(await page.getByRole("heading", { level: 1 }).innerText()).toBe(
      adminTitle,
    );
    expect(await page.locator("table").last().innerText()).toBe(adminRatios);
  });
});

test.describe("Issue 22 — Build public screening-report search", () => {
  test("#22 Draft reports are not publicly accessible.", async ({
    page,
    request,
  }) => {
    test.fail(
      true,
      "BUG: getPublicPublishedReport has no status filter, so /screening-report/<draft id> renders the draft (src/lib/reports/actions.ts).",
    );
    const res = await request.get(`/screening-report/${DRAFT}`);
    expect(res.status(), "draft report URL").toBe(404);
    await page.goto("/screening-report");
    await page.locator("#s9-q").fill("Apple");
    await expect(page.locator(`#s9-p button`)).toHaveCount(1);
    // Unknown ids are a 404, not a server error.
    expect(
      (await request.get("/screening-report/does-not-exist")).status(),
    ).toBe(404);
  });

  test("#22 Search returns relevant securities quickly.", async ({ page }) => {
    await page.goto("/screening-report");
    for (const q of ["AAPL", "apple", "Apple Inc"]) {
      const started = Date.now();
      await page.locator("#s9-q").fill(q);
      await expect(page.locator("#s9-p button").first()).toContainText(/Apple/);
      expect(Date.now() - started, `search for "${q}"`).toBeLessThan(1_000);
    }
    await page.locator("#s9-p button").first().click();
    await expect(page).toHaveURL(new RegExp(`/screening-report/${PUBLISHED}$`));
  });

  test("#22 User can distinguish published, under-review, and unavailable reports.", async ({
    page,
  }) => {
    await page.goto("/screening-report");
    // The legend explains each state.
    await expect(
      page.getByText("Under review", { exact: true }).first(),
    ).toBeVisible();
    // A published report shows its result badge in search.
    await page.locator("#s9-q").fill("AAPL");
    await expect(page.locator("#s9-p button .badge").first()).toBeVisible();
    // An unavailable one says so.
    await page.locator("#s9-q").fill("ZZZZQ");
    await expect(
      page.getByText(/No published report for "ZZZZQ" yet/),
    ).toBeVisible();
  });
});

test.describe("Issue 23 — Build public screening-report page", () => {
  test("#23 Report clearly identifies methodology and data period.", async ({
    page,
  }) => {
    test.fail(
      true,
      "BUG: the report page labels the methodology only when slug === 'aaoifi', but the seeded slug is 'aaoifi-aligned', so it shows 'Result differs by methodology'.",
    );
    await page.goto(REPORT_URL);
    const report = await reportRow(PUBLISHED);
    const [m] =
      await sql`select name from screening_methodologies where id = ${report.methodology_id}`;
    await expect(page.getByText(m.name).first()).toBeVisible();
    await expect(
      page.getByText(report.data_period.label).first(),
    ).toBeVisible();
  });

  test("#23 Every material claim has a visible source.", async ({ page }) => {
    await page.goto(REPORT_URL);
    const evidence = page.locator("section", {
      has: page.getByRole("heading", { name: "Evidence and sources" }),
    });
    const links = evidence.locator("a[href^='http']");
    expect(await links.count()).toBeGreaterThan(0);
    for (const l of await links.all()) await expect(l).toBeVisible();
  });

  test("#23 Report does not use unsupported “halal” or “haram” claims.", async ({
    page,
  }) => {
    await page.goto(REPORT_URL);
    const text = await page.locator("main").innerText();
    const claims = text.match(/[^.\n]*\b(halal|haram)\b[^.\n]*/gi) ?? [];
    // The words may only appear to say the report is NOT such a ruling.
    const unsupported = claims.filter(
      (c) => !/\b(not|isn’t|isn't|doesn’t|doesn't|no|never)\b/i.test(c),
    );
    expect(unsupported).toEqual([]);
  });

  test("#23 Page is mobile-friendly and accessible.", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(REPORT_URL);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    const axe = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test.describe("Issue 24 — Add report save, share, and update requests", () => {
  test("#24 User can save or share without creating an account.", async ({
    page,
    inbox,
  }) => {
    test.fail(
      true,
      "BUG: saveReportByEmail writes audit_logs with actor_id 'public' (uuid column) and fails; it also sends no email.",
    );
    await page.goto(REPORT_URL);
    await expect(page.locator("#p9-lk")).toHaveValue(
      new RegExp(`/screening-report/${PUBLISHED}$`),
    );

    await page.locator("#p9-em").fill(inbox);
    await page.locator("#save-report").getByRole("checkbox").check();
    await page.getByRole("button", { name: "Email me this report" }).click();
    await expect(
      page.locator("#save-report").getByRole("status"),
    ).toBeVisible();
    const email = await waitForEmail(inbox);
    expect(email.text).toContain(`/screening-report/${PUBLISHED}`);
  });

  test("#24 Update requests do not expose private user data.", async ({
    page,
    request,
  }) => {
    test.fail(
      true,
      "BUG: submitReportUpdateRequest writes audit_logs with actor_id 'public' (uuid column), so the request fails.",
    );
    await page.goto(REPORT_URL);
    const form = page.locator("#request-update");
    await form.getByText("A newer filing is available").click();
    await form.locator("#p9-rn").fill("FY2026 10-K is out.");
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.getByRole("status")).toBeVisible();

    // Nothing about the requester comes back on the public page or API.
    const html = await (await request.get(REPORT_URL)).text();
    expect(html).not.toContain("FY2026 10-K is out.");
    const [row] = await sql`
      select changed_fields::text as body from audit_logs
      where action = 'report.update_requested' order by created_at desc limit 1`;
    expect(row.body).not.toMatch(
      /@|x-forwarded-for|user-agent|\b\d{1,3}(\.\d{1,3}){3}\b/i,
    );
  });

  test("#24 Admin can see which reports users request for review.", async ({
    page,
    signInAs,
  }) => {
    test.fail(
      true,
      "BUG: update requests can't be saved (actor_id 'public' into a uuid column), so the admin list stays empty.",
    );
    await page.goto(REPORT_URL);
    const form = page.locator("#request-update");
    await form.getByText("Something is missing").click();
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.getByRole("status")).toBeVisible();

    await signInAs("viewer");
    await page.goto("/admin/screening-reports");
    const panel = page.locator("section", {
      hasText: /Update requests \(\d+\)/,
    });
    await expect(panel.getByText(PUBLISHED).first()).toBeVisible();
  });
});
