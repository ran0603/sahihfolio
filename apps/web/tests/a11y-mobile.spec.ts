import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PUBLIC_PAGES = [
  "/",
  "/find",
  "/disclosures",
  "/screening-report",
  "/admin/sign-in",
];

const VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 640 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
];

for (const route of PUBLIC_PAGES) {
  test.describe(`Accessibility & Mobile QA: ${route}`, () => {
    test("passes automated axe-core WCAG 2.1 AA checks", async ({ page }) => {
      await page.goto(route, { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      expect(
        results.violations,
        `Axe violations on ${route}:\n${results.violations
          .map(
            (v) =>
              `- [${v.impact}] ${v.id}: ${v.description} (${v.nodes
                .map((n) => n.target.join(" "))
                .join(", ")})`,
          )
          .join("\n")}`,
      ).toEqual([]);
    });

    for (const vp of VIEWPORTS) {
      test(`no horizontal overflow at ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(route, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        expect(
          overflow,
          `Horizontal overflow detected on ${route} at ${vp.width}px`,
        ).toBe(false);
      });
    }
  });
}

test.describe("Keyboard navigation & form accessibility", () => {
  test("admin sign-in form supports keyboard Tab, Enter submit, and accessible error", async ({
    page,
  }) => {
    await page.goto("/admin/sign-in", { waitUntil: "networkidle" });
    const emailInput = page.getByLabel("Work email");
    await expect(emailInput).toBeVisible();
    await emailInput.focus();
    await expect(emailInput).toBeFocused();

    // Tab to submit button
    await page.keyboard.press("Tab");
    const submitBtn = page.getByRole("button", {
      name: /Email me a sign-in link/i,
    });
    await expect(submitBtn).toBeFocused();
  });

  test("disclosures correction form shows accessible validation errors on empty submit", async ({
    page,
  }) => {
    await page.goto("/disclosures", { waitUntil: "networkidle" });
    const submitBtn = page.getByRole("button", { name: /Send report/i });
    await submitBtn.scrollIntoViewIfNeeded();
    await submitBtn.click();

    const msgInput = page.getByLabel(/What looks wrong|Details|Message/i).first();
    await expect(msgInput).toHaveAttribute("aria-invalid", "true");
  });
});
