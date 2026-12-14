# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: a11y-mobile.spec.ts >> Accessibility & Mobile QA: /find >> passes automated axe-core WCAG 2.1 AA checks
- Location: tests/a11y-mobile.spec.ts:20:5

# Error details

```
Error: Axe violations on /find:
- [serious] link-in-text-block: Ensure links are distinguished from surrounding text in a way that does not rely on color (a[href="#"])

expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 70

- Array []
+ Array [
+   Object {
+     "description": "Ensure links are distinguished from surrounding text in a way that does not rely on color",
+     "help": "Links must be distinguishable without relying on color",
+     "helpUrl": "https://dequeuniversity.com/rules/axe/4.14/link-in-text-block?application=playwright",
+     "id": "link-in-text-block",
+     "impact": "serious",
+     "nodes": Array [
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "contrastRatio": 1.78,
+               "messageKey": "fgContrast",
+               "nodeColor": "#2d4b73",
+               "parentColor": "#667085",
+               "requiredContrastRatio": 3,
+             },
+             "id": "link-in-text-block",
+             "impact": "serious",
+             "message": "The link has insufficient color contrast of 1.78:1 with the surrounding text. (Minimum contrast is 3:1, link text: #2d4b73, surrounding text: #667085)",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<span>No email needed to see your results. We never ask for ID, bank or brokerage details.<!-- --> <a href=\"#\">How we source data</a></span>",
+                 "target": Array [
+                   ".fnote > span",
+                 ],
+               },
+             ],
+           },
+           Object {
+             "data": null,
+             "id": "link-in-text-block-style",
+             "impact": "serious",
+             "message": "The link has no styling (such as underline) to distinguish it from the surrounding text",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<span>No email needed to see your results. We never ask for ID, bank or brokerage details.<!-- --> <a href=\"#\">How we source data</a></span>",
+                 "target": Array [
+                   ".fnote > span",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   The link has insufficient color contrast of 1.78:1 with the surrounding text. (Minimum contrast is 3:1, link text: #2d4b73, surrounding text: #667085)
+   The link has no styling (such as underline) to distinguish it from the surrounding text",
+         "html": "<a href=\"#\">How we source data</a>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "a[href=\"#\"]",
+         ],
+       },
+     ],
+     "tags": Array [
+       "cat.color",
+       "wcag2a",
+       "wcag141",
+       "TTv5",
+       "TT13.a",
+       "EN-301-549",
+       "EN-9.1.4.1",
+       "RGAAv4",
+       "RGAA-10.6.1",
+     ],
+   },
+ ]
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
      - navigation "Primary" [ref=e6]:
        - link "Options Finder" [ref=e7] [cursor=pointer]:
          - /url: ""
        - link "Screening Reports" [ref=e8] [cursor=pointer]:
          - /url: /screening-report
        - link "Methodology" [ref=e9] [cursor=pointer]:
          - /url: /methodology
        - link "Disclosures" [ref=e10] [cursor=pointer]:
          - /url: /disclosures
      - generic [ref=e11]:
        - button "Toggle theme" [ref=e12] [cursor=pointer]
        - link "Find my options" [ref=e13] [cursor=pointer]:
          - /url: ""
  - main [ref=e15]:
    - generic [ref=e16]:
      - link "Back to home" [ref=e17] [cursor=pointer]:
        - /url: /
      - generic [ref=e20]:
        - complementary "Your answers" [ref=e21]:
          - paragraph [ref=e22]: Options finder
          - paragraph [ref=e23]: Five short questions. No sign-up needed.
          - list [ref=e24]:
            - listitem [ref=e25]:
              - button "1 Country Not answered yet" [ref=e26] [cursor=pointer]:
                - generic [ref=e27]: "1"
                - generic [ref=e28]:
                  - generic [ref=e29]: Country
                  - generic [ref=e30]: Not answered yet
            - listitem [ref=e31]:
              - button "2 Investor type Not answered yet" [ref=e32] [cursor=pointer]:
                - generic [ref=e33]: "2"
                - generic [ref=e34]:
                  - generic [ref=e35]: Investor type
                  - generic [ref=e36]: Not answered yet
            - listitem [ref=e37]:
              - button "3 Interests Not answered yet" [ref=e38] [cursor=pointer]:
                - generic [ref=e39]: "3"
                - generic [ref=e40]:
                  - generic [ref=e41]: Interests
                  - generic [ref=e42]: Not answered yet
            - listitem [ref=e43]:
              - button "4 Amounts Optional Not set" [disabled] [ref=e44]:
                - generic [ref=e45]: "4"
                - generic [ref=e46]:
                  - generic [ref=e47]:
                    - text: Amounts
                    - generic [ref=e48]: Optional
                  - generic [ref=e49]: Not set
            - listitem [ref=e50]:
              - button "5 Preferences Optional Not set" [disabled] [ref=e51]:
                - generic [ref=e52]: "5"
                - generic [ref=e53]:
                  - generic [ref=e54]:
                    - text: Preferences
                    - generic [ref=e55]: Optional
                  - generic [ref=e56]: Not set
          - generic [ref=e61]:
            - text: Saved on this device while you answer.
            - button "Start over" [ref=e62] [cursor=pointer]
        - form "Where do you live?" [ref=e63]:
          - generic [ref=e64]:
            - generic [ref=e65]:
              - generic [ref=e66]:
                - generic [ref=e67]: Step 4 of 5
                - generic [ref=e68]: About 2 minutes
              - progressbar "Progress" [ref=e69]
            - generic [ref=e75]:
              - group [ref=e76]:
                - generic [ref=e77]:
                  - heading "Where do you live?" [level=2] [ref=e78]
                  - paragraph [ref=e79]: Provider access and rules depend on your country of residence.
                  - generic [ref=e80]: Country of residence
                  - combobox "Country of residence" [ref=e82]:
                    - option "Select your country" [selected]
                    - option "Malaysia"
                    - option "Indonesia"
                    - option "Singapore"
                    - option "United Kingdom"
                    - option "United States"
                    - option "Another country"
                    - option "Loading countries…" [disabled]
                    - option "Couldn't load countries" [disabled]
                  - paragraph [ref=e84]: Select your country to see relevant options.
              - paragraph [ref=e87]:
                - generic [ref=e91]:
                  - text: No email needed to see your results. We never ask for ID, bank or brokerage details.
                  - link "How we source data" [ref=e92] [cursor=pointer]:
                    - /url: "#"
            - generic [ref=e93]:
              - button "Back" [disabled] [ref=e94]
              - button "Continue" [ref=e98] [cursor=pointer]
  - contentinfo [ref=e102]:
    - generic [ref=e103]:
      - paragraph [ref=e104]: Sahihfolio provides general educational information. It does not provide personalized investment, tax, legal, accounting, or Shariah advice. Verify details directly with each provider before making a decision.
      - navigation [ref=e105]:
        - link "Methodology" [ref=e106] [cursor=pointer]:
          - /url: /methodology
        - link "Disclosures" [ref=e107] [cursor=pointer]:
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
> 36 |       ).toEqual([]);
     |         ^ Error: Axe violations on /find:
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
  51 |         ).toBe(false);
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