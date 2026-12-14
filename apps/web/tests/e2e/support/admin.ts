import type { Page } from "@playwright/test";

/** Open a provider's management tray on /admin/providers. */
export async function openProviderTray(page: Page, name: string) {
  await page.goto("/admin/providers");
  await page.getByLabel("Search providers by name, slug or country").fill(name);
  const row = page.locator("li.sl-r").filter({ hasText: name }).first();
  await row
    .getByRole("button", { name: new RegExp(`Manage\\s+${name}`) })
    .click();
  return row;
}

/** Wording a published record must never use without attribution. */
export const UNSUPPORTED_CLAIMS =
  /\b(100% halal|fully halal|guaranteed halal|certified halal by sahihfolio|sahihfolio[- ]certified|risk[- ]free|guaranteed returns?)\b/i;
