import {
  db,
  screeningReports as r,
  screeningMethodologies as m,
  securities as s,
} from "@sahihfolio/database";
import { checkPublishReadiness } from "@sahihfolio/shared";
import { eq } from "drizzle-orm";

export async function getReportReview(id: string) {
  const [row] = await db
    .select({ report: r, methodology: m, security: s })
    .from(r)
    .innerJoin(m, eq(r.methodologyId, m.id))
    .innerJoin(s, eq(r.securityId, s.id))
    .where(eq(r.id, id))
    .limit(1);
  if (!row) return null;

  const readiness = checkPublishReadiness(
    row.report as any,
    row.methodology.thresholds as any,
  );
  return { ...row, readiness };
}
