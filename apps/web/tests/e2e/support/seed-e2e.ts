// E2E fixtures, applied after migrations and the real seed scripts.
// Run by db-server.mjs against the throwaway e2e database only.
//
// Providers are cloned from seeded rows in SQL, so fixtures always match the
// real data shape.

import { client } from "@sahihfolio/database/node-client";
import { seed as seedScreening } from "../../../../../packages/database/src/seed-screening";
import { E2E_USERS } from "./env.mjs";

const sql = client;

async function main() {
  const host = new URL(process.env.DATABASE_URL!).hostname;
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
    throw new Error(`Refusing to seed e2e fixtures into ${host}`);
  }

  // Admin, editor and viewer accounts. Verified, so magic-link sign-in works.
  for (const u of Object.values(E2E_USERS)) {
    await sql`
      insert into "user" (name, email, email_verified, role)
      values (${u.name}, ${u.email}, true, ${u.role})
      on conflict (email) do update set role = excluded.role, email_verified = true`;
  }
  const [admin] =
    await sql`select id from "user" where email = ${E2E_USERS.admin.email}`;

  async function cloneProvider(
    fromSlug: string,
    slug: string,
    name: string,
    overrides: {
      countries: string[];
      status: "published" | "draft";
      isAffiliated?: boolean;
      reviewedDaysAgo: number | null;
    },
  ) {
    const reviewedAt =
      overrides.reviewedDaysAgo === null
        ? null
        : new Date(Date.now() - overrides.reviewedDaysAgo * 86_400_000);
    await sql`
      insert into providers (
        slug, name, type, countries, markets, asset_types, fees,
        account_requirements, halal_screening, minimum_investment, pros, cons,
        website_url, disclosure_url, is_affiliated, status, last_reviewed_at,
        review_status, reviewed_by, reviewed_at, review_window_days)
      select
        ${slug}::text, ${name}::text, type, ${JSON.stringify(overrides.countries)}::jsonb, markets,
        asset_types, fees, account_requirements, halal_screening,
        minimum_investment, pros, cons, website_url, disclosure_url,
        ${String(overrides.isAffiliated ?? false)}::text::boolean, -- a bare '::boolean' on a text param reads as false
        ${overrides.status}::text,
        ${(reviewedAt ?? new Date()).toISOString()}::timestamptz,
        ${reviewedAt ? "reviewed" : "draft"}::review_status,
        ${reviewedAt ? admin.id : null}::uuid,
        ${reviewedAt?.toISOString() ?? null}::timestamptz,
        review_window_days
      from providers where slug = ${fromSlug}
      -- Reseeding a reused database resets the fixture to its known state.
      on conflict (slug) do update set
        name = excluded.name, countries = excluded.countries,
        is_affiliated = excluded.is_affiliated, status = excluded.status,
        last_reviewed_at = excluded.last_reviewed_at,
        review_status = excluded.review_status,
        reviewed_by = excluded.reviewed_by, reviewed_at = excluded.reviewed_at`;
  }

  // Published, reviewed 200 days ago: must show as stale in admin.
  await cloneProvider(
    "interactive-brokers",
    "e2e-stale-broker",
    "E2E Stale Broker",
    {
      countries: ["MY"],
      status: "published",
      reviewedDaysAgo: 200,
    },
  );

  // Published referral (affiliated) provider in GB: the referral disclosure
  // must appear next to it in results.
  await cloneProvider(
    "wahed-invest",
    "e2e-referral-robo",
    "E2E Referral Robo",
    {
      countries: ["GB"],
      status: "published",
      isAffiliated: true,
      reviewedDaysAgo: 5,
    },
  );

  // Draft with no reviewer: must be blocked from publishing.
  await cloneProvider(
    "interactive-brokers",
    "e2e-draft-unreviewed",
    "E2E Draft Unreviewed",
    {
      countries: ["US"],
      status: "draft",
      reviewedDaysAgo: null,
    },
  );

  // Screening: the repo's screening seed (published AAPL report, v1) plus a
  // draft copy that must never be publicly reachable.
  await seedScreening();
  // The admin report workflow only offers published methodologies.
  await sql`update screening_methodologies set status = 'published'`;
  await sql`
    insert into screening_reports (
      public_id, security_id, methodology_id, version, result, status,
      summary_explanation, data_period, business_activity, financial_ratios,
      sources, limitations)
    select 'e2e-draft-report', security_id, methodology_id, version + 1,
      result, 'draft', summary_explanation, data_period, business_activity,
      financial_ratios, sources, limitations
    from screening_reports where public_id = 'aapl-aaoifi-2026-10'
    on conflict (public_id) do update set
      status = 'draft', sources = excluded.sources,
      reviewed_by = null, reviewed_at = null, published_at = null`;

  console.log("[e2e-db] fixtures ready");
}

main()
  .then(() => sql.end())
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error(error);
    await sql.end();
    process.exit(1);
  });
