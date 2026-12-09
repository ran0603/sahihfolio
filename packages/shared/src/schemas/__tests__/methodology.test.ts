import { describe, it, expect } from "vitest";
import { createMethodologySchema } from "../screening";

const ok = {
  slug: "aaoifi-aligned",
  name: "AAOIFI-aligned",
  description: "Ten chars or more.",
  businessActivityRules: "Rules for activity.",
  financialRatioRules: "Rules for ratios.",
  thresholds: [
    {
      key: "non_permissible_income",
      label: "Non-permissible income",
      max: 5,
      unit: "percent",
    },
  ],
  sourceUrl: "https://example.com/m",
  lastReviewedAt: "2026-10-01",
};

describe("createMethodologySchema", () => {
  it("accepts a valid methodology", () =>
    expect(createMethodologySchema.safeParse(ok).success).toBe(true));
  it("rejects non-https source", () =>
    expect(
      createMethodologySchema.safeParse({ ...ok, sourceUrl: "http://x.com" })
        .success,
    ).toBe(false));
  it("rejects empty thresholds", () =>
    expect(
      createMethodologySchema.safeParse({ ...ok, thresholds: [] }).success,
    ).toBe(false));
  it("rejects future review date", () =>
    expect(
      createMethodologySchema.safeParse({ ...ok, lastReviewedAt: "2999-01-01" })
        .success,
    ).toBe(false));
});
