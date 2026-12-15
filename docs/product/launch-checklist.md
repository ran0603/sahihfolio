# MVP launch readiness checklist (Issue 27)

**Last run:** 2026-12-14 · **Branch:** `27-prepare-mvp-launch-checklist` · **Production:** https://sahihfolio.com

**Verdict: NOT READY TO LAUNCH.** Production can't reach its database: every database-backed route returns HTTP 500 after a 30-second timeout. The fix is on this branch and verified on the local Workers runtime, but it isn't deployed yet (P0-1). Two data blockers remain: no provider has been formally reviewed, and four of the five launch countries have no source URLs. The end-to-end acceptance suite then found three more P0s in the app itself: the finder never shows results (P0-4), providers listed in more than one country never appear in the finder (P0-5), and draft screening reports are public (P0-6).

Legend: ✅ pass · ❌ fail (P0, blocks launch) · ⚠️ pass with follow-ups · ⏳ needs a manual or production check

| #   | Check                                         | Status                                   |
| --- | --------------------------------------------- | ---------------------------------------- |
| 1   | 3–5 countries have complete provider data     | ⚠️                                       |
| 2   | 10–20 provider records reviewed and published | ❌                                       |
| 3   | Finder end-to-end flow                        | ❌ P0-4, P0-5                            |
| 4   | Email capture and transactional email         | ❌                                       |
| 5   | Analytics events                              | ✅ fixed on this branch, needs deploying |
| 6   | Methodology and disclosures pages             | ❌ until P0-1 fix is deployed            |
| 7   | Accessibility and mobile QA                   | ✅ (with coverage gaps)                  |
| 8   | No unsupported compliance claims published    | ✅                                       |
| 9   | Production monitoring and error tracking      | ✅ added on this branch, needs deploying |

---

## P0 blockers

### P0-1: Production database connection fails on Cloudflare Workers

- **Symptom:** `GET /api/countries`, `/disclosures` and `/screening-report` on https://sahihfolio.com return **500 after about 30 s**. `/`, `/find` and `/methodology` render because they don't query the database. Submitting the finder calls `/api/find-options`, which writes to the database, so the core flow is broken.
- **Reproduced locally:** I ran the built Worker with `wrangler dev` against the same Neon database and got the same 500s. These are the logs (now visible thanks to the new `onRequestError` hook):
  1. `ERR_OPTION_NOT_IMPLEMENTED: The options.rejectUnauthorized option is not implemented`. postgres.js turns `sslmode=require` into `rejectUnauthorized: false`, and the Workers `node:tls` shim doesn't support that option.
  2. With `ssl: "verify-full"` that error goes away, but the TLS upgrade then fails with `Cannot call releaseLock() on a reader with outstanding read promises`, followed by `CONNECT_TIMEOUT`. Using direct TLS (`sslnegotiation: "direct"`) fails on `ALPNProtocols`. Making `postgres` a `serverExternalPackages` entry so the bundler picks its `workerd` build doesn't help either.
- **Fix (on this branch, not deployed):** `packages/database/src/index.ts` now uses Neon's HTTP driver (`@neondatabase/serverless` with `drizzle-orm/neon-http`) when `DATABASE_URL` is a `*.neon.tech` host, and postgres.js for anything else (local Postgres, CI). The HTTP driver sends each query as a single `fetch`, so it runs on Workers and a shared module-level client is safe. It doesn't support interactive transactions. The app doesn't use them, and better-auth's Drizzle adapter only does for MySQL. The seed scripts, which use a transaction, now import the Node-only `packages/database/src/node-client.ts` (postgres.js).
- **Verified locally:** I ran the built Worker in `wrangler dev` against the production Neon database. `/api/countries`, `/disclosures`, `/screening-report`, `/results/:publicId` and `/screening-report/:publicId` all return 200 in 0.04–0.45 s (previously 500 after 30 s), with no errors in the Worker log. I didn't exercise the finder's `POST /api/find-options` because it writes to production. Run it after deploy (check 3).
- **Also check:** `wrangler.jsonc` has no `compatibility_flags`. OpenNext requires `nodejs_compat`. Confirm whether it's set in the Cloudflare dashboard, and if so, move it into `wrangler.jsonc` so the config lives in source.
- **Done when:** `curl https://sahihfolio.com/api/countries` returns 200 in under 2 s, and the finder run in check 3 passes in production.

### P0-2: No provider record has been formally reviewed

All 21 published providers have `review_status = draft`, `reviewed_by = NULL` and `reviewed_at = NULL`. Issue 8 says to "review and publish only verified entries", so each record needs to go through the admin review step (`/admin/providers/:id/edit`), which sets the reviewer and the review date.

### P0-3: Country records lack sources

`source_urls` is empty for **US, GB, MY and SG**. Only CA has sources (CIRO and CRA). Add the regulator and tax-authority URLs that support each country's `regulatory_notes` and `restrictions`.

---

### P0-4: The finder never reaches the results page

`handleSubmit` in `apps/web/app/(site)/find/page.tsx` reads `data.output.matches`, `data.dataVersion` and `data.publicId`. `POST /api/find-options` returns `{ resultId, country, matches: { matches, exclusions }, disclaimer }`. The handler throws `TypeError: Cannot read properties of undefined (reading 'matches')` after the snapshot is saved, so every visitor stays on step 5 and `finder_completed` is never tracked. This happens on any database, not only in production. Found by the e2e suite (#10, #14, #25).

### P0-5: Providers offered in more than one country never appear in the finder

`getProvidersByCountry` (`apps/web/src/lib/providers/get-provider-by-country.ts`) filters with `eq(providers.countries, [country])`: exact equality on the whole array. Any provider whose `countries` lists two or more codes (Interactive Brokers, Wahed Invest and others) is never matched. Use a containment check (`countries @> '["MY"]'`). Found by e2e #6.

### P0-6: Draft screening reports are publicly readable

`getPublicPublishedReport` (`apps/web/src/lib/reports/actions.ts`) has no `status = 'published'` filter, so `/screening-report/<publicId>` renders drafts. An unknown id throws (HTTP 500) instead of returning 404. Found by e2e #22.

## 1. Launch countries have complete provider data ⚠️

Read-only query against the production database on 2026-12-14. All five countries are `published`.

| Country | Published providers | Country source URLs |
| ------- | ------------------: | ------------------: |
| CA      |                   4 |                   2 |
| GB      |                   5 |                0 ❌ |
| MY      |                  14 |                0 ❌ |
| SG      |            **1** ⚠️ |                0 ❌ |
| US      |                   5 |                0 ❌ |

- **SG has only one provider (Interactive Brokers)**, a self-directed broker with no built-in Shariah screening. Either add 2–3 SG providers or drop SG from the launch set. Four countries still meets the 3–5 target.
- `baraka` and `sarwa` are published for **AE**, which isn't a launch country. They're invisible in the finder, so this is harmless, but unpublish them or add AE deliberately.

## 2. 10–20 provider records reviewed and published ❌

- 21 published and 1 draft (`amundi-islamic-etfs`, correctly held back because no Islamic ETF could be verified). 21 is just over the 20 ceiling, which is fine.
- **Sources:** every published provider has at least one primary source URL embedded in its record (between 1 and 5 distinct URLs each). ✅
- **Weak sources:** `questrade` cites a third-party blog ("best halal investing apps"), and `cur8-capital`, `sarwa` and `baraka` each have only one URL. Strengthen these during the P0-2 review.
- `provider_sources` (the normalized join table) is empty for every provider. Sources currently exist only inside the JSON fields. Not a launch blocker, but the admin "sources" views that rely on the join table will show nothing.
- **Review status:** see P0-2. ❌

## 3. Finder end-to-end flow ❌

- `/find` renders in production (200, about 1.7 s).
- Submitting the finder calls `POST /api/find-options`, which writes a `result_snapshots` row. That write fails because of P0-1. The latest snapshot in the database is from **2026-12-07**, so there have been no successful finder runs since then.
- **To re-verify after P0-1:** pick each launch country → submit → land on `/results/:publicId` → open a provider source link → copy the share link and open it in a private window.

## 4. Email capture and transactional email ❌

- Code path: `POST /api/save-result` → `createEmailCapture` inserts the row and sends a Resend email with an unsubscribe link → `/unsubscribe?token=…`. The logic is correct.
- It's blocked in production by P0-1 (the insert fails). The database has one capture, from 2026-11-05.
- **To re-verify after P0-1:** save a result with a test inbox you control, confirm the email arrives from `EMAIL_FROM` and both links work, then unsubscribe and confirm `unsubscribed_at` is set.
- **Follow-ups (not blocking):**
  - `/api/save-result` uses the rate-limit key `"find-options"`, so it shares a bucket with the finder. Give it its own key.
  - The JSON response includes the `unsubscribeToken`. Return only what the client needs.

## 5. Analytics events ✅ (fixed on this branch, needs deploying)

- **Bug found:** `posthog.init()` was never called anywhere, so every `track()` call in production was a silent no-op and no events reached PostHog.
- **Fix:** `apps/web/instrumentation-client.ts` now initializes PostHog in production when `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` is set. It's anonymous by default (`person_profiles: "identified_only"`) and honours Do Not Track.
- **Events instrumented:** `finder_started`, `finder_country_selected`, `finder_completed`, `result_viewed`, `result_saved`, `result_shared`, `email_captured`, `result_source_clicked`, `provider_outbound_clicked`, `screening_search_started`, `screening_search_submitted`, `security_selected`, `security_selected_from_browse`.
- **To re-verify after deploy:** open PostHog Live events, run one finder flow, and confirm every event from `finder_started` through `provider_outbound_clicked` arrives.
- `NEXT_PUBLIC_*` values are inlined at build time, so the token must be in the environment of whatever machine or CI runs `pnpm --filter @sahihfolio/web deploy`.

## 6. Methodology and disclosures pages ❌

- `/methodology`: 200 in production ✅. It states plainly that Sahihfolio doesn't issue religious rulings.
- `/disclosures`: **500 in production** (it reads the referral register from the database; see P0-1).
- Both pass the axe and overflow checks locally (section 7).

## 7. Accessibility and mobile QA ✅

`npx playwright test` (from `apps/web`): **27 / 27 passed**.

- axe-core WCAG 2.1 AA on `/`, `/find`, `/disclosures`, `/methodology`, `/screening-report` and `/admin/sign-in`.
- No horizontal overflow at 320, 768 and 1280 px on all six routes.
- Visible keyboard focus, keyboard-only admin sign-in, and accessible form error states.

**Coverage gaps:** `/results/:publicId` and `/screening-report/:publicId` aren't in the suite because they need seeded IDs. Add them once a fixture result exists. The suite also isn't run in CI yet, since the web package has no `test` script.

## 8. No unsupported compliance claims ✅

- I scanned all 22 provider records for "certified", "guarantee", "Shariah-compliant", "fatwa", "endorsed" and similar wording. Every hit is attributed to the provider or its named Shariah adviser and comes with a "verify the fund's documents" caveat, or it's a negative finding (for example, Sarwa "does not hold an Islamic Window endorsement").
- The public page copy has the right disclaimers: not a fatwa, no accuracy guarantee, and consult a qualified scholar and a licensed adviser.
- **Fixed:** the public error page said "Our telemetry monitors exceptions…", which wasn't true. It's true now (section 9). The error page also showed raw stack traces to the public; they're now hidden in production.

## 9. Production monitoring and error tracking ✅ (added on this branch)

| Layer            | What                                                                                                                      | Where                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Client errors    | PostHog exception autocapture (`capture_exceptions: true`)                                                                | `apps/web/instrumentation-client.ts`                                       |
| Error boundaries | `posthog.captureException` with the digest and boundary name                                                              | `app/error.tsx`, `app/global-error.tsx`, `app/admin/(dashboard)/error.tsx` |
| Server errors    | `onRequestError` writes a structured JSON log line and sends a PostHog `$exception`. Request headers are never forwarded. | `apps/web/instrumentation.ts`                                              |
| Platform logs    | Cloudflare Workers Logs (`observability.enabled`)                                                                         | `apps/web/wrangler.jsonc`                                                  |

To finish after deploy:

- [ ] In PostHog, create an alert on `$exception` count (for example, more than 5 in 10 minutes).
- [ ] Add an external uptime check on `https://sahihfolio.com/api/countries`, which exercises the database. Free tiers of Better Stack or UptimeRobot are enough.

---

## Other fixes made during this run

- `pnpm lint` crashed with an out-of-memory error locally because ESLint was walking the 100+ MB `.open-next` build output. Build directories are now ignored in `packages/config/eslint/base.js`.

## Smaller issues found (not blocking launch)

- `/sitemap.xml` and `/og/default.png` return 404. The Open Graph image is referenced in the site metadata, so link previews are broken.
- The ESLint config has no TypeScript or React rules, so `pnpm lint` passes without checking much.
- CI runs on Node 22, but `package.json` requires Node 24.21 or later.

## Automated check results (2026-12-14)

| Command                               | Result                                    |
| ------------------------------------- | ----------------------------------------- |
| `pnpm typecheck`                      | ✅ 4/4 packages                           |
| `pnpm lint`                           | ✅ after the ignore fix (it OOM'd before) |
| `pnpm test`                           | ✅ 123/123 (shared)                       |
| `npx playwright test`                 | ✅ 27/27                                  |
| `pnpm --filter @sahihfolio/web build` | ✅ with the new instrumentation           |

## End-to-end acceptance suite (2026-12-14)

`pnpm test:e2e` runs a Playwright test for each of the 83 acceptance criteria in `github-issues.md`. It uses a throwaway local database seeded by the real seed scripts. See [`apps/web/tests/e2e/README.md`](../../apps/web/tests/e2e/README.md). Criteria the product doesn't meet yet are marked `test.fail(true, "BUG: …")`, so the suite stays green and lists each defect.

Defects found, beyond P0-4 to P0-6 above:

| Criterion                          | Defect                                                                                                                                                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #4 Shared schemas have unit tests  | `correction`, `country`, `result-snapshot`, `source` and `uuid` schemas have no tests.                                                                                                                    |
| #4 No duplicated domain enums      | `INVESTOR_TYPES`, `FEE_KINDS` and `PROVIDER_TYPES` are redefined in `apps/web`.                                                                                                                           |
| #5 Schema changes can be generated | The drizzle-kit snapshot lacks the better-auth tables, so `db:generate` emits a destructive migration (drops `users`).                                                                                    |
| #7 Server-side publish check       | `publishProvider` never calls `assertPublishable`; only the disabled button stops it. Found by code review; the UI can't reach it.                                                                        |
| #10 Clear errors                   | Finder step errors are always `hidden` and Continue doesn't validate.                                                                                                                                     |
| #16 Preview                        | The provider edit page's "Preview by country" panel is hard-coded (MY, SG, AE) and its buttons do nothing.                                                                                                |
| #17 Discoverable                   | The finder's "How we source data" link goes to `#`.                                                                                                                                                       |
| #21 Publishing creates a version   | No admin UI publishes a report (the Publish button is unwired), and `publishReport` never writes a `screening_report_versions` row.                                                                       |
| #21 Exact preview                  | The admin report preview renders its own ratio table, not the public page.                                                                                                                                |
| #23 Methodology                    | The report labels the methodology only when its slug is `aaoifi`; the seed uses `aaoifi-aligned`, so it says "Result differs by methodology".                                                             |
| #24 Save, update requests          | `saveReportByEmail`, `submitReportUpdateRequest`, `trackReportShare` and `submitSecurityRequest` write `audit_logs.actor_id = 'public'` into a uuid column and fail. Saving a report also sends no email. |
| #26 README                         | `.env.example` lacks `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`.                                                                                                                                          |

## Acceptance criteria

- [ ] **All P0 issues are closed.** Blocked by P0-1 to P0-6. Also confirm issues 1–18 and 25–26 are closed on GitHub (I couldn't check this; the GitHub connector isn't authorized in this session).
- [ ] **Core user flow works in production.** Blocked by P0-1 and P0-4.
- [ ] **Legal, editorial and accessibility checks pass.** Accessibility ✅ and claims ✅. Editorial is blocked by P0-2 and P0-3.
