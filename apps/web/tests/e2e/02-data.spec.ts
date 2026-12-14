// Epic 2: Data foundation (Issues 6–8).

import { test, expect } from "./support/fixtures";
import { sql } from "./support/db";
import { LAUNCH_COUNTRIES, runFinderApi } from "./support/finder";
import { E2E_USERS } from "./support/env.mjs";
import { openProviderTray, UNSUPPORTED_CLAIMS } from "./support/admin";

test.describe("Issue 6 — Implement country and provider schema", () => {
  test("#6 A provider can be linked to multiple countries.", async ({
    request,
  }) => {
    const [{ countries }] = await sql`
      select countries from providers where slug = 'interactive-brokers'`;
    expect(countries.length).toBeGreaterThan(1);

    for (const code of countries.filter((c: string) =>
      LAUNCH_COUNTRIES.includes(c as never),
    )) {
      const res = await runFinderApi(request, { countryCode: code });
      expect(
        res.matches.matches.map((m) => m.provider.slug),
        `interactive-brokers is offered in ${code}`,
      ).toContain("interactive-brokers");
    }
  });

  test("#6 Published providers can be filtered by country and product type.", async ({
    request,
  }) => {
    const res = await runFinderApi(request, {
      countryCode: "GB",
      productInterest: "etfs",
    });
    expect(res.matches.matches.length).toBeGreaterThan(0);
    for (const m of res.matches.matches) {
      expect(m.provider.status).toBe("published");
      expect(m.provider.countries).toContain("GB");
      const assetTypes = (
        m.provider as unknown as {
          assetTypes: { type: string; supported: boolean }[];
        }
      ).assetTypes;
      expect(assetTypes.some((a) => a.type === "etfs" && a.supported)).toBe(
        true,
      );
    }
    // Something was filtered out for the product type, not just the country.
    expect(
      res.matches.exclusions.some((e) => e.reason.includes("product interest")),
    ).toBe(true);
  });

  test("#6 Every provider has at least one source and review date.", async () => {
    const rows = await sql`
      select slug, last_reviewed_at, to_jsonb(p)::text as body
      from providers p where status = 'published'`;
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.last_reviewed_at, `${r.slug} has a review date`).not.toBeNull();
      expect(r.body, `${r.slug} cites at least one source URL`).toMatch(
        /"url":\s*"https?:\/\//,
      );
    }
  });
});

test.describe("Issue 7 — Implement source and review metadata", () => {
  test("#7 A provider cannot be published without a source and review date.", async ({
    page,
    signInAs,
  }) => {
    await signInAs("admin");
    const row = await openProviderTray(page, "E2E Draft Unreviewed");

    // The admin UI blocks it and says why...
    await expect(
      row.getByText("Record a review date and reviewer."),
    ).toBeVisible();
    const publish = row.getByRole("button", { name: "Publish", exact: true });
    await expect(publish).toBeDisabled();

    // ...and the server must refuse too, even if the button is forced on.
    await publish.evaluate((b: HTMLButtonElement) => (b.disabled = false));
    await publish.click();
    await row
      .getByRole("button", { name: "Publish", exact: true })
      .last()
      .click();
    await page.waitForTimeout(1500);
    const [{ status }] = await sql`
      select status from providers where slug = 'e2e-draft-unreviewed'`;
    expect(status, "server published an unreviewed provider").toBe("draft");
  });

  test("#7 Stale records display a “needs review” state in admin.", async ({
    page,
    signInAs,
  }) => {
    await signInAs("viewer");
    await page.goto("/admin/providers");
    await expect(
      page
        .getByText(/published provider.*(needs?|need) review|over 90 days/i)
        .first(),
    ).toBeVisible();
    await page
      .getByLabel("Search providers by name, slug or country")
      .fill("E2E Stale Broker");
    const row = page.locator("li.sl-r").filter({ hasText: "E2E Stale Broker" });
    await expect(row.getByText(/stale|needs review/i).first()).toBeVisible();
    // A freshly reviewed one does not.
    await page
      .getByLabel("Search providers by name, slug or country")
      .fill("E2E Referral Robo");
    const fresh = page
      .locator("li.sl-r")
      .filter({ hasText: "E2E Referral Robo" });
    await expect(fresh.getByText(/stale|needs review/i)).toHaveCount(0);
  });

  test("#7 Admin edits are recorded with actor, timestamp, and changed fields.", async ({
    page,
    signInAs,
  }) => {
    await signInAs("editor");
    const [provider] =
      await sql`select id, name from providers where slug = 'e2e-referral-robo'`;
    const startedAt = new Date();
    await page.goto(`/admin/providers/${provider.id}/edit`);
    const name = page.locator("#pf-name");
    await name.fill(`${provider.name} (edited)`);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: /saved/i }).first(),
    ).toBeVisible();

    const [log] = await sql`
      select a.actor_id, a.created_at, a.changed_fields, u.email
      from audit_logs a join "user" u on u.id = a.actor_id
      where a.entity_id = ${provider.id} and a.created_at >= ${startedAt}
      order by a.created_at desc limit 1`;
    expect(log, "an audit row was written").toBeTruthy();
    expect(log.email).toBe(E2E_USERS.editor.email);
    expect(new Date(log.created_at).getTime()).toBeGreaterThanOrEqual(
      startedAt.getTime() - 1000,
    );
    expect(JSON.stringify(log.changed_fields)).toContain("(edited)");

    // Put it back for other tests.
    await sql`update providers set name = ${provider.name} where id = ${provider.id}`;
  });
});

test.describe("Issue 8 — Seed initial provider research dataset", () => {
  test("#8 Every published provider has at least one primary source.", async () => {
    // Primary = the provider's own site, a regulator, or an official source;
    // not a blog or news write-up.
    const rows =
      await sql`select slug, to_jsonb(p)::text as body from providers p where status = 'published'`;
    const missing = rows
      .filter(
        (r) => !/"sourceType":\s*"(provider|regulator|official)"/.test(r.body),
      )
      .map((r) => r.slug);
    expect(missing).toEqual([]);
  });

  test("#8 No provider is published with unsupported claims.", async () => {
    const rows =
      await sql`select slug, to_jsonb(p)::text as body from providers p where status = 'published'`;
    const offenders = rows
      .filter((r) => UNSUPPORTED_CLAIMS.test(r.body))
      .map((r) => r.slug);
    expect(offenders).toEqual([]);

    // Every positive Shariah-screening claim carries a source.
    const unsourced = await sql`
      select slug from providers
      where status = 'published'
        and (halal_screening->>'supported')::boolean
        and halal_screening->'source'->>'url' is null
        and halal_screening->>'sourceUrl' is null`;
    expect(unsourced.map((r) => r.slug)).toEqual([]);
  });

  test("#8 Seed data covers all launch countries.", async () => {
    const countries =
      await sql`select code from countries where status = 'published' order by code`;
    expect(countries.map((c) => c.code)).toEqual([...LAUNCH_COUNTRIES]);
    for (const code of LAUNCH_COUNTRIES) {
      const [{ n }] = await sql`
        select count(*)::int as n from providers
        where status = 'published' and countries ? ${code}`;
      expect(n, `published providers in ${code}`).toBeGreaterThan(0);
    }
  });
});
