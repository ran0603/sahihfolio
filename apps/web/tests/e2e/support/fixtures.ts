import { test as base, expect, type Page } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { E2E_BASE_URL, E2E_OUTBOX_DIR, E2E_USERS } from "./env.mjs";

export { expect };

export type AnalyticsEvent = {
  event: string;
  properties: Record<string, unknown>;
};

export type OutboxEmail = {
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
  sentAt: string;
};

export type Role = keyof typeof E2E_USERS;

type Fixtures = {
  /** Events passed to `track()`. In development it logs `[analytics]` to the console. */
  analytics: AnalyticsEvent[];
  /** A unique inbox address for this test, so outbox lookups never collide. */
  inbox: string;
  signInAs: (role: Role) => Promise<void>;
};

/** Read every captured email sent to `to` (newest last). */
export async function readOutbox(to: string): Promise<OutboxEmail[]> {
  let files: string[] = [];
  try {
    files = (await readdir(E2E_OUTBOX_DIR)).sort();
  } catch {
    return [];
  }
  const emails = await Promise.all(
    files.map(
      async (f) =>
        JSON.parse(
          await readFile(join(E2E_OUTBOX_DIR, f), "utf8"),
        ) as OutboxEmail,
    ),
  );
  return emails.filter((e) => e.to.toLowerCase() === to.toLowerCase());
}

/** Wait for the next email to `to`, ignoring the `alreadySeen` earlier ones. */
export async function waitForEmail(
  to: string,
  alreadySeen = 0,
): Promise<OutboxEmail> {
  let found: OutboxEmail | undefined;
  await expect
    .poll(
      async () => {
        const all = await readOutbox(to);
        found = all[alreadySeen];
        return Boolean(found);
      },
      { message: `waiting for an email to ${to}`, timeout: 20_000 },
    )
    .toBe(true);
  return found!;
}

export function linksIn(email: OutboxEmail): string[] {
  return [...email.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
}

/**
 * Resolve once React has hydrated every control on the page. Until then a
 * click on a client-side form does a plain HTML submit (and reloads), which
 * in `next dev` under load can take several seconds.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const controls = document.querySelectorAll(
        "button, input, select, textarea",
      );
      return [...controls].every((el) =>
        Object.keys(el).some((k) => k.startsWith("__reactProps")),
      );
    },
    undefined,
    { timeout: 45_000 },
  );
}

/**
 * Sign in through the real magic-link flow. `viaForm` drives the sign-in
 * page (used where sign-in itself is under test); otherwise the link is
 * requested from the same auth endpoint the form calls.
 */
export async function signIn(
  page: Page,
  email: string,
  { viaForm = false } = {},
): Promise<void> {
  const before = (await readOutbox(email)).length;
  if (viaForm) {
    await page.goto("/admin/sign-in");
    await page.getByLabel("Work email").fill(email);
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByText(/a sign-in link is on its way/)).toBeVisible();
  } else {
    const res = await page.request.post("/api/auth/sign-in/magic-link", {
      data: { email, callbackURL: "/admin" },
      headers: { origin: E2E_BASE_URL },
    });
    expect(res.ok(), `magic-link request: ${res.status()}`).toBe(true);
  }
  const message = await waitForEmail(email, before);
  const url = `${message.text} ${message.html}`.match(
    /https?:\/\/[^\s"'<>]*magic-link\/verify[^\s"'<>]*/,
  )?.[0];
  expect(url, "sign-in email contains a magic link").toBeTruthy();
  await page.goto(url!.replace(/&amp;/g, "&"));
  await page.waitForURL(/\/admin(?!\/sign-in)/);
}

let ipCounter = 0;

export const test = base.extend<Fixtures>({
  // Every navigation waits for hydration (see waitForHydration).
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const res = await goto(url, options);
      await waitForHydration(page);
      return res;
    };
    await use(page);
  },

  // The public APIs rate-limit per `x-forwarded-for`. Give each test its own
  // client IP so parallel tests don't throttle each other.
  extraHTTPHeaders: async ({}, use, testInfo) => {
    ipCounter += 1;
    const n = testInfo.workerIndex * 1000 + ipCounter;
    await use({
      "x-forwarded-for": `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}`,
    });
  },

  analytics: async ({ page }, use) => {
    const events: AnalyticsEvent[] = [];
    page.on("console", async (msg) => {
      if (!msg.text().startsWith("[analytics]")) return;
      const args = msg.args();
      try {
        const event = (await args[1]?.jsonValue()) as string;
        const properties = ((await args[2]?.jsonValue()) ?? {}) as Record<
          string,
          unknown
        >;
        events.push({ event, properties });
      } catch {
        // Page navigated before the args could be read.
      }
    });
    await use(events);
  },

  inbox: async ({}, use, testInfo) => {
    // Random suffix: the outbox folder outlives a run, so the test id alone
    // would match emails from earlier runs.
    const id = `${testInfo.testId}${randomUUID().slice(0, 8)}`.replace(
      /[^a-z0-9]/gi,
      "",
    );
    await use(`e2e+${id}@example.test`);
  },

  signInAs: async ({ page }, use) => {
    await use((role: Role) => signIn(page, E2E_USERS[role].email));
  },
});

/** Wait until `track(name)` has fired, then return the matching events. */
export async function expectEvent(
  events: AnalyticsEvent[],
  name: string,
): Promise<AnalyticsEvent> {
  await expect
    .poll(() => events.some((e) => e.event === name), {
      message: `analytics event "${name}"`,
    })
    .toBe(true);
  return events.find((e) => e.event === name)!;
}
