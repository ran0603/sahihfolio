# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: a11y-mobile.spec.ts >> Accessibility & Mobile QA: /find >> no horizontal overflow at mobile-320
- Location: tests/a11y-mobile.spec.ts:40:7

# Error details

```
Error: Horizontal overflow detected on /find at 320px

expect(received).toBe(expected) // Object.is equality

Expected: false
Received: true
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner [ref=e2]:
    - generic [ref=e3]:
      - link "Sf Sahihfolio" [ref=e4] [cursor=pointer]:
        - /url: /
        - generic [ref=e5]: Sf
        - text: Sahihfolio
      - generic [ref=e6]:
        - button "Toggle theme" [ref=e7] [cursor=pointer]
        - button "Open menu" [ref=e8] [cursor=pointer]
  - main [ref=e11]:
    - form "Where do you live?" [ref=e14]:
      - generic [ref=e15]:
        - generic [ref=e16]:
          - generic [ref=e17]:
            - generic [ref=e18]: Step 4 of 5
            - generic [ref=e19]: About 2 minutes
          - progressbar "Progress" [ref=e20]
        - generic [ref=e26]:
          - group [ref=e27]:
            - generic [ref=e28]:
              - heading "Where do you live?" [level=2] [ref=e29]
              - paragraph [ref=e30]: Provider access and rules depend on your country of residence.
              - generic [ref=e31]: Country of residence
              - combobox "Country of residence" [ref=e33]:
                - option "Select your country" [selected]
                - option "Malaysia"
                - option "Indonesia"
                - option "Singapore"
                - option "United Kingdom"
                - option "United States"
                - option "Another country"
                - option "Loading countries…" [disabled]
                - option "Couldn't load countries" [disabled]
              - paragraph [ref=e35]: Select your country to see relevant options.
          - paragraph [ref=e38]:
            - generic [ref=e42]:
              - text: No email needed to see your results. We never ask for ID, bank or brokerage details.
              - link "How we source data" [ref=e43] [cursor=pointer]:
                - /url: "#"
        - generic [ref=e44]:
          - button "Back" [disabled] [ref=e45]
          - button "Continue" [ref=e49] [cursor=pointer]
  - contentinfo [ref=e53]:
    - generic [ref=e54]:
      - paragraph [ref=e55]: Sahihfolio provides general educational information. It does not provide personalized investment, tax, legal, accounting, or Shariah advice. Verify details directly with each provider before making a decision.
      - navigation [ref=e56]:
        - link "Methodology" [ref=e57] [cursor=pointer]:
          - /url: /methodology
        - link "Disclosures" [ref=e58] [cursor=pointer]:
          - /url: /disclosures
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import AxeBuilder from "@axe-core/playwright";
  3  | 
  4  | const PUBLIC_PAGES = [
  5  |   "/",
  6  |   "/find",
  7  |   "/disclosures",
  8  |   "/screening-report",
  9  |   "/admin/sign-in",
  10 | ];
  11 | 
  12 | const VIEWPORTS = [
  13 |   { name: "mobile-320", width: 320, height: 640 },
  14 |   { name: "tablet-768", width: 768, height: 1024 },
  15 |   { name: "desktop-1280", width: 1280, height: 800 },
  16 | ];
  17 | 
  18 | for (const route of PUBLIC_PAGES) {
  19 |   test.describe(`Accessibility & Mobile QA: ${route}`, () => {
  20 |     test("passes automated axe-core WCAG 2.1 AA checks", async ({ page }) => {
  21 |       await page.goto(route, { waitUntil: "networkidle" });
  22 |       const results = await new AxeBuilder({ page })
  23 |         .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
  24 |         .analyze();
  25 | 
  26 |       expect(
  27 |         results.violations,
  28 |         `Axe violations on ${route}:\n${results.violations
  29 |           .map(
  30 |             (v) =>
  31 |               `- [${v.impact}] ${v.id}: ${v.description} (${v.nodes
  32 |                 .map((n) => n.target.join(" "))
  33 |                 .join(", ")})`,
  34 |           )
  35 |           .join("\n")}`,
  36 |       ).toEqual([]);
  37 |     });
  38 | 
  39 |     for (const vp of VIEWPORTS) {
  40 |       test(`no horizontal overflow at ${vp.name}`, async ({ page }) => {
  41 |         await page.setViewportSize({ width: vp.width, height: vp.height });
  42 |         await page.goto(route, { waitUntil: "networkidle" });
  43 |         const overflow = await page.evaluate(
  44 |           () =>
  45 |             document.documentElement.scrollWidth >
  46 |             document.documentElement.clientWidth,
  47 |         );
  48 |         expect(
  49 |           overflow,
  50 |           `Horizontal overflow detected on ${route} at ${vp.width}px`,
> 51 |         ).toBe(false);
     |           ^ Error: Horizontal overflow detected on /find at 320px
  52 |       });
  53 |     }
  54 |   });
  55 | }
  56 | 
  57 | test.describe("Keyboard navigation & form accessibility", () => {
  58 |   test("admin sign-in form supports keyboard Tab, Enter submit, and accessible error", async ({
  59 |     page,
  60 |   }) => {
  61 |     await page.goto("/admin/sign-in", { waitUntil: "networkidle" });
  62 |     const emailInput = page.getByLabel("Work email");
  63 |     await expect(emailInput).toBeVisible();
  64 |     await emailInput.focus();
  65 |     await expect(emailInput).toBeFocused();
  66 | 
  67 |     // Tab to submit button
  68 |     await page.keyboard.press("Tab");
  69 |     const submitBtn = page.getByRole("button", {
  70 |       name: /Email me a sign-in link/i,
  71 |     });
  72 |     await expect(submitBtn).toBeFocused();
  73 |   });
  74 | 
  75 |   test("disclosures correction form shows accessible validation errors on empty submit", async ({
  76 |     page,
  77 |   }) => {
  78 |     await page.goto("/disclosures", { waitUntil: "networkidle" });
  79 |     const submitBtn = page.getByRole("button", { name: /Send report/i });
  80 |     await submitBtn.scrollIntoViewIfNeeded();
  81 |     await submitBtn.click();
  82 | 
  83 |     const msgInput = page.getByLabel(/What looks wrong|Details|Message/i).first();
  84 |     await expect(msgInput).toHaveAttribute("aria-invalid", "true");
  85 |   });
  86 | });
  87 | 
```