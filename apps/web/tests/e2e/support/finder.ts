import type { APIRequestContext, Page } from "@playwright/test";
import { expect } from "./fixtures";

export type FinderInput = {
  countryCode: string;
  investorType?: string;
  productInterest?: string;
  startingAmount?: number;
  recurringContribution?: number;
  preferences?: {
    halalScreeningRequired?: boolean;
    islamicAccountPreferred?: boolean;
    localCurrencyPreferred?: boolean;
  };
};

export type FinderResponse = {
  resultId: string;
  matches: {
    matches: Array<{
      provider: {
        id: string;
        slug: string;
        name: string;
        countries: string[];
        status: string;
        isAffiliated: boolean;
      };
      score: number;
      reasons: string[];
    }>;
    exclusions: Array<{ providerId: string; reason: string }>;
  };
  disclaimer: string;
};

export const LAUNCH_COUNTRIES = ["CA", "GB", "MY", "SG", "US"] as const;

export async function runFinderApi(
  request: APIRequestContext,
  input: FinderInput,
): Promise<FinderResponse> {
  const res = await request.post("/api/find-options", {
    data: {
      investorType: "beginner",
      productInterest: "all",
      ...input,
    },
  });
  expect(res.status(), await res.text()).toBe(200);
  return (await res.json()) as FinderResponse;
}

/**
 * Drive the five-step finder UI the way a user would, using only the
 * keyboard (Tab / Space / Enter). Returns once the submit button is pressed.
 */
export async function completeFinderWithKeyboard(
  page: Page,
  countryName: string,
): Promise<void> {
  await page.goto("/find");

  const country = page.getByLabel("Country of residence");
  await country.focus();
  await country.selectOption({ label: countryName });
  await pressContinue(page);

  // Step 2: investor type. Focus the first radio and pick it with Space.
  await page.locator('input[name="u57-investor"]').first().focus();
  await page.keyboard.press("Space");
  await pressContinue(page);

  // Step 3: product interest.
  await page.locator('input[name="u57-product"]').first().focus();
  await page.keyboard.press("Space");
  await pressContinue(page);

  // Step 4: amounts (optional) and step 5: preferences (optional).
  await pressContinue(page);
}

async function pressContinue(page: Page) {
  const next = page.locator('[data-act="next"]');
  await next.focus();
  await page.keyboard.press("Enter");
}
