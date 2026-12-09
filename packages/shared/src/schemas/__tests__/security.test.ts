import { describe, it, expect } from "vitest";
import { createSecuritySchema } from "../screening";

const base = {
  symbol: "aapl",
  name: "Apple Inc.",
  slug: "apple-inc",
  assetType: "stocks",
  exchange: "NASDAQ",
  countryCode: "us",
} as const;

describe("createSecuritySchema", () => {
  it("uppercases symbol and country", () => {
    const r = createSecuritySchema.parse(base);
    expect(r.symbol).toBe("AAPL");
    expect(r.countryCode).toBe("US");
  });
  it("accepts a valid ISIN and rejects a bad one", () => {
    expect(
      createSecuritySchema.safeParse({ ...base, isin: "US0378331005" }).success,
    ).toBe(true);
    expect(
      createSecuritySchema.safeParse({ ...base, isin: "BAD" }).success,
    ).toBe(false);
  });
  it("treats empty ISIN as undefined", () => {
    expect(
      createSecuritySchema.parse({ ...base, isin: "" }).isin,
    ).toBeUndefined();
  });
  it("rejects missing required fields", () => {
    expect(createSecuritySchema.safeParse({ ...base, name: "" }).success).toBe(
      false,
    );
  });
});
