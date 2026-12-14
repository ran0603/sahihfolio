# End-to-end acceptance suite

Playwright tests for every acceptance criterion in
[`docs/product/github-issues.md`](../../../../docs/product/github-issues.md)
(Issues 1–27, 83 criteria). Each test's title is the criterion's exact text,
prefixed with its issue number, for example
`#11 Results are deterministic for identical inputs and data version.`
`00-coverage.spec.ts` fails if a criterion in the issue list has no test.

| File                     | Issues                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| `01-platform.spec.ts`    | 1–5: monorepo, app shell, CI, shared package, database package                                  |
| `02-data.spec.ts`        | 6–8: provider schema, source/review metadata, seed dataset                                      |
| `03-finder.spec.ts`      | 9–14: landing page, intake form, matching, results, save/share, analytics                       |
| `04-admin-trust.spec.ts` | 15–18: admin auth and roles, provider CRUD, methodology, disclosures                            |
| `05-screening.spec.ts`   | 19–24: screening-report model, ratios, admin workflow, search, report page, save/share/requests |
| `06-launch.spec.ts`      | 25–27: WCAG 2.2 AA, mobile, keyboard, documentation, launch checklist                           |

## Running it

```bash
pnpm test:e2e
```

One run:

1. Starts a throwaway Postgres (`embedded-postgres`, port 54329) unless
   `E2E_DATABASE_URL` points at one. CI uses the job's Postgres service.
2. Applies every migration, then runs the real seeds (`db:seed`,
   `db:seed:providers`) plus `support/seed-e2e.ts`. That adds the test-only
   admin/editor/viewer accounts and providers in known states: stale, has a
   referral link, draft and unreviewed. It also adds a draft screening report.
3. Starts `next dev` on port 3100 against that database. Emails are written
   to a local outbox folder (`EMAIL_OUTBOX_DIR`) instead of being sent.
   PostHog is off; `track()` logs `[analytics]` to the console, and the tests
   read the events from there.

The suite refuses any database host other than localhost. It never touches
the database in your `.env`.

Optional:

- `GITHUB_TOKEN` checks branch protection on `main` (#3) and open P0 issues
  (#27). Without it those parts are skipped.
- `E2E_PRODUCTION_URL=https://sahihfolio.com` smoke-tests production for #27
  "Core user flow works in production". It is read-only apart from one
  anonymous finder result, and sends no email.

Re-running locally reuses a database server that is already up (port 54330
answers "ready"). Stop it to start from a fresh seed.

## Known product defects

Tests for criteria the product does not meet yet are marked
`test.fail(true, "BUG: …")`. They pass while the defect exists. Once the
defect is fixed they fail with "expected to fail", which is the cue to delete
the annotation. List them with:

```bash
grep -rn 'BUG:' apps/web/tests/e2e/*.spec.ts
```
