// Epic 3: Halal options finder (Issues 9–14).

import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  test,
  expect,
  expectEvent,
  linksIn,
  waitForEmail,
} from "./support/fixtures";
import { sql } from "./support/db";
import {
  LAUNCH_COUNTRIES,
  completeFinderWithKeyboard,
  runFinderApi,
} from "./support/finder";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(1);
}

/** Create a result through the API and open its page. */
async function openResult(
  page: Page,
  request: Parameters<typeof runFinderApi>[0],
  countryCode = "MY",
) {
  const res = await runFinderApi(request, {
    countryCode,
    startingAmount: 123457,
  });
  await page.goto(`/results/${res.resultId}`);
  await expect(page.locator("article").first()).toBeVisible();
  return res;
}

/** Fill and send the "Save this result" form on a results page. */
async function saveResult(page: Page, email: string) {
  const aside = page.getByRole("complementary", { name: "Save and share" });
  await aside.getByLabel("Email address").fill(email);
  await aside.getByRole("checkbox").check();
  await aside.getByRole("button", { name: "Email me this result" }).click();
}

test.describe("Issue 9 — Build options-finder landing page", () => {
  test("#9 Landing page communicates the tool’s purpose in under five seconds.", async ({
    page,
  }) => {
    await page.goto("/"); // warm the dev compile; we measure a real visit
    const started = Date.now();
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    expect(Date.now() - started).toBeLessThan(5_000);

    await expect(h1).toContainText(/halal-investing options/i);
    await expect(h1).toContainText(/your country/i);
    // Purpose and the first action sit above the fold.
    const viewport = page.viewportSize()!;
    for (const el of [
      h1,
      page.getByRole("button", { name: /Find my options/ }),
    ]) {
      const box = await el.boundingBox();
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
    }
  });

  test("#9 CTA routes to `/find`.", async ({ page }) => {
    await page.goto("/");
    await page
      .getByLabel("Country of residence")
      .first()
      .selectOption({ label: "Malaysia" });
    await page.getByRole("button", { name: /Find my options/ }).click();
    await expect(page).toHaveURL(/\/find(\?|$)/);
  });

  test("#9 Mobile layout is usable.", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expectNoHorizontalOverflow(page);
    const cta = page.getByRole("button", { name: /Find my options/ });
    await page
      .getByLabel("Country of residence")
      .first()
      .selectOption({ label: "Malaysia" });
    await expect(cta).toBeInViewport();
    const box = await cta.boundingBox();
    expect(box!.height, "tap target height").toBeGreaterThanOrEqual(44);
    await cta.click();
    await expect(page).toHaveURL(/\/find/);
  });
});

test.describe("Issue 10 — Build guided intake form", () => {
  test("#10 User can complete the form in under two minutes.", async ({
    page,
  }) => {
    test.fail(
      true,
      "BUG: /find's handleSubmit reads data.output.matches / data.publicId, but /api/find-options returns {resultId, matches:{matches,exclusions}} — it throws and never reaches /results (app/(site)/find/page.tsx).",
    );
    const started = Date.now();
    await completeFinderWithKeyboard(page, "Malaysia");
    await page.getByRole("button", { name: /Show my options/ }).click();
    await page.waitForURL(/\/results\/[0-9a-f-]{36}$/, { timeout: 30_000 });
    expect(Date.now() - started).toBeLessThan(120_000);
  });

  test("#10 Invalid or missing required fields show clear errors.", async ({
    page,
    request,
  }) => {
    test.fail(
      true,
      "BUG: the finder's step error messages are always `hidden` and Continue doesn't validate (app/(site)/find/page.tsx).",
    );
    // UI: continuing without a country must show an error, not move on.
    await page.goto("/find");
    await page.locator('[data-act="next"]').click();
    await expect(
      page.getByRole("alert").filter({ hasText: /country/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Where do you live?" }),
    ).toBeVisible();

    // API: every invalid field gets a human-readable message.
    const res = await request.post("/api/find-options", {
      data: { countryCode: "", investorType: "nope", startingAmount: -5 },
    });
    expect(res.status()).toBe(422);
    const { fieldErrors } = await res.json();
    expect(fieldErrors.countryCode?.[0]).toMatch(/country/i);
    expect(fieldErrors.investorType?.[0]).toMatch(/investor type/i);
    expect(fieldErrors.startingAmount?.[0]).toMatch(/negative/i);
  });

  test("#10 Form works on mobile and with keyboard navigation.", async ({
    page,
  }) => {
    test.fail(
      true,
      "BUG: /find's handleSubmit reads data.output.matches / data.publicId, but /api/find-options returns {resultId, matches:{matches,exclusions}} — it throws and never reaches /results (app/(site)/find/page.tsx).",
    );
    await page.setViewportSize({ width: 375, height: 812 });
    await completeFinderWithKeyboard(page, "Malaysia");
    await expectNoHorizontalOverflow(page);
    const submit = page.locator('[data-act="next"]');
    await submit.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/results\//, { timeout: 30_000 });
  });
});

test.describe("Issue 11 — Implement deterministic matching engine", () => {
  test("#11 Results are deterministic for identical inputs and data version.", async ({
    request,
  }) => {
    const input = {
      countryCode: "MY",
      productInterest: "etfs",
      preferences: { halalScreeningRequired: true },
    };
    const a = await runFinderApi(request, input);
    const b = await runFinderApi(request, input);
    const shape = (r: typeof a) =>
      r.matches.matches.map((m) => [m.provider.slug, m.score, m.reasons]);
    expect(shape(b)).toEqual(shape(a));
    expect(b.matches.exclusions).toEqual(a.matches.exclusions);
    expect(a.resultId).not.toBe(b.resultId);

    const rows = await sql`
      select data_version from result_snapshots where public_id in (${a.resultId}, ${b.resultId})`;
    expect(new Set(rows.map((r) => r.data_version)).size).toBe(1);
  });

  test("#11 Every result explains why it appeared.", async ({ request }) => {
    for (const code of LAUNCH_COUNTRIES) {
      const res = await runFinderApi(request, { countryCode: code });
      for (const m of res.matches.matches) {
        expect(
          m.reasons.length,
          `${m.provider.slug} in ${code}`,
        ).toBeGreaterThan(0);
        expect(m.reasons[0]).toMatch(/^Available to .+-based investors$/);
      }
    }
  });

  test("#11 No provider unavailable in the user’s country is returned.", async ({
    request,
  }) => {
    for (const code of LAUNCH_COUNTRIES) {
      const res = await runFinderApi(request, { countryCode: code });
      for (const m of res.matches.matches) {
        expect(
          m.provider.countries,
          `${m.provider.slug} offered in ${code}`,
        ).toContain(code);
        expect(m.provider.status).toBe("published");
      }
    }
    // A draft provider listed for US is never returned.
    const us = await runFinderApi(request, { countryCode: "US" });
    expect(us.matches.matches.map((m) => m.provider.slug)).not.toContain(
      "e2e-draft-unreviewed",
    );
  });
});

test.describe("Issue 12 — Build results page", () => {
  test("#12 User can understand why each option was included.", async ({
    page,
    request,
  }) => {
    const res = await openResult(page, request);
    const articles = page.locator("article");
    await expect(articles).toHaveCount(res.matches.matches.length);
    for (const article of await articles.all()) {
      await expect(
        article.getByText(/^Included because it is .{10,}/),
      ).toBeVisible();
    }
  });

  test("#12 All financial values show units and currency.", async ({
    page,
    request,
  }) => {
    await openResult(page, request);
    const facts = page.locator("article dl.facts > div");
    // Numeric values need a unit; descriptive ones ("Free", "Fund-specific") don't.
    const unit =
      /%|\bbps\b|\b[A-Z]{3}\b|[$£€¥]|RM\s?\d|\b(board )?lots?\b|\bunits?\b|\bshares?\b/i;
    const bad: string[] = [];
    for (const fact of await facts.all()) {
      const label = (await fact.locator("dt").innerText()).trim();
      if (!/fee|minimum|investment/i.test(label)) continue;
      const value = (await fact.locator("dd").innerText()).trim();
      if (!/\d/.test(value)) continue;
      if (!unit.test(value)) bad.push(`${label}: "${value}"`);
    }
    expect(bad, "values without a unit or currency").toEqual([]);
  });

  test("#12 Every material claim links to a source.", async ({
    page,
    request,
  }) => {
    await openResult(page, request);
    for (const article of await page.locator("article").all()) {
      const name = await article.locator("h4").innerText();
      const sources = article.locator('a[data-act="source"]');
      expect(await sources.count(), `${name} has source links`).toBeGreaterThan(
        0,
      );
      for (const link of await sources.all()) {
        expect(await link.getAttribute("href"), `${name} source link`).toMatch(
          /^https?:\/\//,
        );
      }
    }
  });

  test("#12 Page is responsive and accessible.", async ({ page, request }) => {
    await openResult(page, request);
    const axe = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoHorizontalOverflow(page);
    }
  });
});

test.describe("Issue 13 — Add save, share, and email capture", () => {
  test("#13 Email is requested only after results are generated.", async ({
    page,
    request,
  }) => {
    await page.goto("/find");
    await expect(page.locator('input[type="email"]')).toHaveCount(0);
    for (const step of ["Where do you live?"]) {
      await expect(page.getByRole("heading", { name: step })).toBeVisible();
    }
    // (The landing page's separate "research updates" sign-up is not part of
    // the finder flow and isn't covered by this criterion.)
    await openResult(page, request);
    await expect(page.getByLabel("Email address")).toBeVisible();
  });

  test("#13 Shared links do not expose sensitive financial data.", async ({
    page,
    request,
    browser,
  }) => {
    const res = await openResult(page, request);
    const shareUrl = await page.locator("#r9-lk").inputValue();
    expect(new URL(shareUrl).pathname).toBe(`/results/${res.resultId}`);
    expect(new URL(shareUrl).search).toBe("");

    // A stranger opening the link sees no amounts the user entered.
    const stranger = await browser.newPage();
    await stranger.goto(`/results/${res.resultId}`);
    const text = await stranger.locator("body").innerText();
    expect(text).not.toMatch(/123[,.\s]?457/);
    await stranger.close();
  });

  test("#13 User can unsubscribe from future emails.", async ({
    page,
    request,
    inbox,
  }) => {
    const res = await openResult(page, request);
    await saveResult(page, inbox);
    const email = await waitForEmail(inbox);
    expect(linksIn(email)).toContainEqual(
      expect.stringContaining(`/results/${res.resultId}`),
    );
    const unsubscribe = linksIn(email).find((l) =>
      l.includes("/unsubscribe?token="),
    );
    expect(unsubscribe, "email has an unsubscribe link").toBeTruthy();

    await page.goto(
      new URL(unsubscribe!).pathname + new URL(unsubscribe!).search,
    );
    await page.getByRole("button", { name: /unsubscribe/i }).click();
    await expect(page.getByText(/unsubscribed/i).first()).toBeVisible();
    const [row] =
      await sql`select unsubscribed_at from email_captures where email = ${inbox}`;
    expect(row.unsubscribed_at).not.toBeNull();
  });
});

test.describe("Issue 14 — Add options-finder analytics", () => {
  test("#14 Core events fire correctly in development.", async ({
    page,
    analytics,
    inbox,
  }) => {
    test.fail(
      true,
      "BUG: /find's handleSubmit reads data.output.matches / data.publicId, but /api/find-options returns {resultId, matches:{matches,exclusions}} — it throws and never reaches /results (app/(site)/find/page.tsx). finder_completed is never tracked.",
    );
    await completeFinderWithKeyboard(page, "Malaysia");
    await expectEvent(analytics, "finder_started");
    await page.getByRole("button", { name: /Show my options/ }).click();
    const completed = await expectEvent(analytics, "finder_completed");
    expect(completed.properties.country_code).toBe("MY");
    await page.waitForURL(/\/results\//);
    await expectEvent(analytics, "result_viewed");
    await saveResult(page, inbox);
    await expectEvent(analytics, "email_captured");
  });

  test("#14 No personally identifiable financial data is sent to analytics.", async ({
    page,
    request,
    analytics,
    inbox,
  }) => {
    await page.goto("/find");
    await expectEvent(analytics, "finder_started");
    await openResult(page, request);
    await expectEvent(analytics, "result_viewed");
    await saveResult(page, inbox);
    await expectEvent(analytics, "email_captured");

    const payload = JSON.stringify(analytics);
    expect(payload).not.toContain(inbox);
    expect(payload).not.toMatch(/@/);
    expect(payload).not.toMatch(/123457/);
    const keys = analytics.flatMap((e) => Object.keys(e.properties));
    expect(
      keys.filter((k) =>
        /amount|contribution|email|name|phone|account/i.test(k),
      ),
    ).toEqual([]);
  });

  test("#14 Team can see completion and save rates.", async ({
    page,
    analytics,
    inbox,
  }) => {
    test.fail(
      true,
      "BUG: /find's handleSubmit reads data.output.matches / data.publicId, but /api/find-options returns {resultId, matches:{matches,exclusions}} — it throws and never reaches /results (app/(site)/find/page.tsx).",
    );
    // Completion rate = finder_completed / finder_started; save rate =
    // email_captured (or result_saved) / result_viewed. All four must fire
    // with the same country so they can be joined in PostHog.
    await completeFinderWithKeyboard(page, "Malaysia");
    await page.getByRole("button", { name: /Show my options/ }).click();
    await page.waitForURL(/\/results\//);
    await saveResult(page, inbox);
    for (const name of [
      "finder_started",
      "finder_completed",
      "result_viewed",
      "email_captured",
    ]) {
      await expectEvent(analytics, name);
    }
    const viewed = analytics.find((e) => e.event === "result_viewed")!;
    const saved = analytics.find((e) => e.event === "email_captured")!;
    expect(saved.properties.public_id).toBe(viewed.properties.public_id);
  });
});
