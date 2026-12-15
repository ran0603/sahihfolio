// Epic 4: Admin and trust (Issues 15–18).

import { test, expect, readOutbox, signIn } from "./support/fixtures";
import { sql } from "./support/db";
import { runFinderApi } from "./support/finder";
import { E2E_USERS } from "./support/env.mjs";
import { openProviderTray, UNSUPPORTED_CLAIMS } from "./support/admin";

const ADMIN_PAGES = [
  "/admin",
  "/admin/providers",
  "/admin/providers/new",
  "/admin/countries",
  "/admin/screening-reports",
];

async function providerStatus(slug: string): Promise<string> {
  const [row] = await sql`select status from providers where slug = ${slug}`;
  return row.status;
}

test.describe("Issue 15 — Build admin authentication and layout", () => {
  test("#15 Unauthenticated users cannot access admin pages.", async ({
    page,
    request,
  }) => {
    for (const path of ADMIN_PAGES) {
      await page.goto(path);
      await expect(page, `${path} redirects to sign-in`).toHaveURL(
        /\/admin\/sign-in/,
      );
      await expect(page.getByText("E2E Referral Robo")).toHaveCount(0);
    }
    // The server-rendered HTML must not leak admin data either.
    const html = await (
      await request.get("/admin/providers", { maxRedirects: 0 })
    ).text();
    expect(html).not.toContain("E2E Referral Robo");

    // Access is invite-only: an unknown address gets no sign-in link.
    const stranger = "e2e-stranger@example.test";
    await page.goto("/admin/sign-in");
    await page.getByLabel("Work email").fill(stranger);
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await page.waitForTimeout(2000);
    expect(await readOutbox(stranger)).toHaveLength(0);
  });

  test("#15 Only authorized roles can publish or archive records.", async ({
    page,
  }) => {
    // Viewer: no way to change status.
    await signIn(page, E2E_USERS.viewer.email);
    let row = await openProviderTray(page, "E2E Referral Robo");
    const archiveAsViewer = row.getByRole("button", {
      name: "Archive",
      exact: true,
    });
    if (await archiveAsViewer.count()) {
      await archiveAsViewer.first().click();
      await row
        .getByRole("button", { name: "Archive", exact: true })
        .last()
        .click();
      await page.waitForTimeout(1500);
    }
    expect(await providerStatus("e2e-referral-robo")).toBe("published");

    // Editor: can edit, but publish/archive need the admin role.
    await page.context().clearCookies();
    await signIn(page, E2E_USERS.editor.email);
    row = await openProviderTray(page, "E2E Referral Robo");
    const archiveAsEditor = row.getByRole("button", {
      name: "Archive",
      exact: true,
    });
    if (await archiveAsEditor.count()) {
      await archiveAsEditor.first().click();
      await row
        .getByRole("button", { name: "Archive", exact: true })
        .last()
        .click();
      await page.waitForTimeout(1500);
    }
    expect(await providerStatus("e2e-referral-robo")).toBe("published");
  });

  test("#15 Admin actions are logged.", async ({ page, signInAs }) => {
    await signInAs("admin");
    const [p] =
      await sql`select id from providers where slug = 'e2e-stale-broker'`;
    const since = new Date();

    const row = await openProviderTray(page, "E2E Stale Broker");
    await row
      .getByRole("button", { name: /Move to draft|Unpublish/ })
      .first()
      .click();
    await row
      .getByRole("button", { name: /Move to draft|Unpublish/ })
      .last()
      .click();
    await expect.poll(() => providerStatus("e2e-stale-broker")).toBe("draft");

    const logs = await sql`
      select a.action, a.changed_fields, u.email from audit_logs a
      join "user" u on u.id = a.actor_id
      where a.entity_id = ${p.id} and a.created_at >= ${since}`;
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].email).toBe(E2E_USERS.admin.email);
    expect(JSON.stringify(logs[0].changed_fields)).toContain("draft");

    await sql`update providers set status = 'published' where id = ${p.id}`;
  });
});

test.describe("Issue 16 — Build country and provider admin CRUD", () => {
  test("#16 Admin can create and publish a provider with sources.", async ({
    page,
    signInAs,
  }) => {
    await signInAs("admin");
    const slug = `e2e-created-${Date.now()}`;
    await page.goto("/admin/providers/new");
    await page.locator("#pf-name").fill("E2E Created Broker");
    await page.locator("#pf-type").selectOption({ index: 1 });
    await page.locator("#pf-slug").fill(slug);
    await page.locator("#pf-disc").fill("https://example.com/disclosures");
    await page.getByRole("checkbox", { name: /Malaysia/ }).check();
    // The source field appears once the provider is said to screen holdings.
    await page
      .locator("label.sevo", { hasText: "It says how it screens holdings" })
      .click();
    await page
      .locator("#pf-meth")
      .fill("Screens holdings against AAOIFI-aligned criteria.");
    await page.locator("#pf-src").fill("https://example.com/shariah-screening");
    await page.getByRole("button", { name: "Create draft" }).click();
    await expect(page.getByText(/draft/i).first()).toBeVisible();
    await expect.poll(() => providerStatus(slug)).toBe("draft");

    const row = await openProviderTray(page, "E2E Created Broker");
    const publish = row.getByRole("button", { name: "Publish", exact: true });
    await expect(publish, "a complete provider can be published").toBeEnabled();
    await publish.click();
    await row
      .getByRole("button", { name: "Publish", exact: true })
      .last()
      .click();
    await expect.poll(() => providerStatus(slug)).toBe("published");
  });

  test("#16 Invalid records cannot be published.", async ({
    page,
    signInAs,
  }) => {
    await signInAs("admin");
    const [{ n: before }] = await sql`select count(*)::int as n from providers`;
    await page.goto("/admin/providers/new");
    await page.locator("#pf-slug").fill("Not A Valid Slug!");
    await page.getByRole("button", { name: "Create draft" }).click();
    await expect(page.getByText("Enter the provider's name.")).toBeVisible();
    await expect(
      page.getByText(/lowercase letters, numbers and single hyphens/),
    ).toBeVisible();
    const [{ n: after }] = await sql`select count(*)::int as n from providers`;
    expect(after).toBe(before);

    // A saved draft that is still incomplete can't be published (see #7).
    const row = await openProviderTray(page, "E2E Draft Unreviewed");
    await expect(
      row.getByRole("button", { name: "Publish", exact: true }),
    ).toBeDisabled();
  });

  test("#16 Admin can preview the public result presentation.", async ({
    page,
    signInAs,
  }) => {
    test.fail(
      true,
      "BUG: the provider edit page's 'Preview by country' panel is hard-coded (MY/SG/AE) and its buttons do nothing (provider-edit-side.tsx).",
    );
    await signInAs("editor");
    const [p] =
      await sql`select id from providers where slug = 'e2e-referral-robo'`;
    await page.goto(`/admin/providers/${p.id}/edit`);
    const [popup] = await Promise.all([
      page.waitForEvent("popup").catch(() => null),
      page
        .getByRole("button", { name: /Preview for United Kingdom/ })
        .click({ timeout: 10_000 }),
    ]);
    const preview = popup ?? page;
    await expect(
      preview.locator("article").filter({ hasText: "E2E Referral Robo" }),
      "the provider's public result card is shown",
    ).toBeVisible();
  });
});

test.describe("Issue 17 — Create methodology page", () => {
  test("#17 A new user can understand Sahihfolio’s evidence standards.", async ({
    page,
  }) => {
    await page.goto("/methodology");
    for (const heading of [
      "How we source information",
      "How we review and update",
      "How the Options Finder works",
      "What we don’t do",
    ]) {
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    }
    const sourcing = page.locator("section", {
      has: page.getByRole("heading", { name: "How we source information" }),
    });
    await expect(sourcing).toContainText(/source/i);
    const review = page.locator("section", {
      has: page.getByRole("heading", { name: "How we review and update" }),
    });
    await expect(review).toContainText(/\d+\s*days|review date|last reviewed/i);
  });

  test("#17 Page uses accurate, non-overclaiming language.", async ({
    page,
  }) => {
    await page.goto("/methodology");
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(UNSUPPORTED_CLAIMS);
    expect(text).not.toMatch(
      /\b(we|sahihfolio) (certif(y|ies)|guarantee[sd]?|approve[sd]?)\b/i,
    );
    await expect(
      page.getByText("Issue religious rulings or fatwas."),
    ).toBeVisible();
  });

  test("#17 Page is discoverable from product surfaces.", async ({
    page,
    request,
  }) => {
    test.fail(
      true,
      "BUG: the finder's 'How we source data' link points to '#' (app/(site)/find/page.tsx).",
    );
    for (const path of ["/", "/find", "/screening-report"]) {
      await page.goto(path);
      await expect(
        page.locator("footer").getByRole("link", { name: /methodology/i }),
        `${path} footer`,
      ).toHaveAttribute("href", "/methodology");
    }
    // In-flow "how we source data" links must lead to it, not to "#".
    await page.goto("/find");
    await expect(
      page.getByRole("link", { name: "How we source data" }),
    ).toHaveAttribute("href", /\/methodology/);
    const res = await runFinderApi(request, { countryCode: "MY" });
    await page.goto(`/results/${res.resultId}`);
    await expect(
      page.getByRole("link", { name: "How we source and review data" }),
    ).toHaveAttribute("href", /\/methodology/);
  });
});

test.describe("Issue 18 — Create disclosures page", () => {
  test("#18 Any referral relationship is disclosed near the relevant result.", async ({
    page,
    request,
  }) => {
    const res = await runFinderApi(request, { countryCode: "GB" });
    await page.goto(`/results/${res.resultId}`);
    const referral = page
      .locator("article")
      .filter({ hasText: "E2E Referral Robo" });
    await expect(referral.getByText(/This is a referral link/)).toBeVisible();
    await expect(
      referral.getByRole("link", { name: "Read our disclosures" }),
    ).toHaveAttribute("href", "/disclosures");
    // Not on providers without a referral relationship.
    const others = page
      .locator("article")
      .filter({ hasNotText: "E2E Referral Robo" });
    await expect(others.getByText(/This is a referral link/)).toHaveCount(0);
  });

  test("#18 Legal and religious-advice limitations are clearly stated.", async ({
    page,
  }) => {
    await page.goto("/disclosures");
    await expect(
      page.getByRole("heading", { name: "Legal notices" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Not advice" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Not a religious ruling" }),
    ).toBeVisible();
    await expect(
      page
        .getByText(/does not provide personalized\s+investment, tax, legal/)
        .first(),
    ).toBeVisible();
    await expect(page.getByText(/It isn’t a fatwa/).first()).toBeVisible();
  });

  test("#18 Page is linked in the site footer and product flows.", async ({
    page,
    request,
  }) => {
    for (const path of ["/", "/find", "/methodology", "/screening-report"]) {
      await page.goto(path);
      await expect(
        page.locator("footer").getByRole("link", { name: /disclosures/i }),
        `${path} footer`,
      ).toHaveAttribute("href", "/disclosures");
    }
    const res = await runFinderApi(request, { countryCode: "MY" });
    await page.goto(`/results/${res.resultId}`);
    await expect(
      page
        .locator(".res-main")
        .getByRole("link", { name: "Read our disclosures" })
        .first(),
    ).toHaveAttribute("href", "/disclosures");
  });
});
