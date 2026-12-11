import {
  db,
  screeningReports as r,
  screeningMethodologies as m,
  securities as s,
} from "@sahihfolio/database";
import { checkPublishReadiness, toPublicReport } from "@sahihfolio/shared";
import { eq } from "drizzle-orm";
import { requireAdminRole } from "../auth/require-admin-role";

export async function getReportPreview(id: string) {
  await requireAdminRole("viewer");

  const [row] = await db
    .select({ report: r, methodology: m, security: s })
    .from(r)
    .innerJoin(m, eq(r.methodologyId, m.id))
    .innerJoin(s, eq(r.securityId, s.id))
    .where(eq(r.id, id))
    .limit(1);
  if (!row) return null;

  return {
    id,
    view: toPublicReport(
      {
        ...row.report,
        security: row.security,
        methodology: row.methodology,
      } as any,
      row.security as any,
      row.methodology as any,
    ),
    readiness: checkPublishReadiness(
      row.report as any,
      row.methodology.thresholds as any,
    ),
  };
}
