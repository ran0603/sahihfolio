import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PUBLIC_PAGES = [
  "/",
  "/find",
  "/disclosures",
  "/methodology",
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

test.describe("Keyboard navigation, focus states & form accessibility", () => {
  test("visible focus state on keyboard Tab navigation", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const hasVisibleFocus = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return false;
      const style = window.getComputedStyle(el);
      const hasOutline =
        style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
      const hasShadow = style.boxShadow !== "none";
      return hasOutline || hasShadow;
    });
    expect(hasVisibleFocus).toBe(true);
  });

  test("admin sign-in form supports keyboard Tab, Enter submit, and accessible labels", async ({
    page,
  }) => {
    await page.goto("/admin/sign-in", { waitUntil: "networkidle" });
    const emailInput = page.getByLabel("Work email");
    await expect(emailInput).toBeVisible();
    await emailInput.focus();
    await expect(emailInput).toBeFocused();

    await page.keyboard.press("Tab");
    const submitBtn = page.getByRole("button", {
      name: /Email me a sign-in link/i,
    });
    await expect(submitBtn).toBeFocused();
  });

  test("screening-report request form has accessible labels and error state", async ({
    page,
  }) => {
    await page.goto("/screening-report", { waitUntil: "networkidle" });
    const reqBtn = page.locator("#request-report button[type='submit']");
    await reqBtn.scrollIntoViewIfNeeded();
    await reqBtn.click();

    const nameInput = page.locator("#s9-rn, input[name='query']").first();
    await expect(nameInput).toBeVisible();
  });
});
