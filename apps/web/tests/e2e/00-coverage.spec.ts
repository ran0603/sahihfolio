// Every acceptance criterion in docs/product/github-issues.md has a test
// whose title is "#<issue> <criterion text>". This keeps the suite and the
// issue list in step when either changes.

import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { test, expect } from "./support/fixtures";

const repo = resolve(__dirname, "../../../..");

function criteria(): { issue: number; text: string }[] {
  const doc = readFileSync(join(repo, "docs/product/github-issues.md"), "utf8");
  const out: { issue: number; text: string }[] = [];
  const sections = doc.split(/^#{2,3} .*?Issue (\d+) — .*$/m);
  for (let i = 1; i < sections.length; i += 2) {
    const issue = Number(sections[i]);
    const body = sections[i + 1].split("**Acceptance criteria**")[1] ?? "";
    // The list ends at the next heading or bold label.
    for (const m of body
      .split(/^(?:#|\*\*)/m)[0]
      .matchAll(/^\s*[-*] (.+)$/gm)) {
      out.push({ issue, text: m[1].trim() });
    }
  }
  return out;
}

test("Every acceptance criterion in github-issues.md has an e2e test", () => {
  const all = criteria();
  expect(
    all.length,
    "criteria parsed from github-issues.md",
  ).toBeGreaterThanOrEqual(70);
  const specs = readdirSync(__dirname)
    .filter((f) => f.endsWith(".spec.ts"))
    .map((f) => readFileSync(join(__dirname, f), "utf8"))
    .join("\n");
  const missing = all
    .map(({ issue, text }) => `#${issue} ${text}`)
    .filter((title) => !specs.includes(title));
  expect(missing).toEqual([]);
});
