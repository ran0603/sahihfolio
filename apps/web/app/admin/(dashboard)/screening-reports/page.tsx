import { db, screeningReports, securities } from "@sahihfolio/database";
import { desc, eq } from "drizzle-orm";
import { requireAdminRole } from "src/lib/auth/require-admin-role";
import { getReportUpdateRequests } from "src/lib/reports/actions";
import ScreeningReportsClient, {
  type ReportResult,
  type ReportStatus,
  type ScreeningReport,
  type SecurityType,
} from "./screening-reports-client";

export const dynamic = "force-dynamic";

function mapStatus(status: string, result: string): ReportStatus {
  if (status === "published") return "pub";
  if (status === "archived" || status === "superseded") return "arc";
  if (status === "draft" && result === "under_review") return "review";
  return "draft";
}

function mapResult(result: string, status: string): ReportResult {
  if (status === "archived" || status === "superseded") return "arc";
  switch (result) {
    case "meets_criteria":
    case "compliant":
      return "ok";
    case "does_not_meet":
    case "non_compliant":
      return "no";
    case "varies_by_methodology":
      return "var";
    case "under_review":
      return "rev";
    case "insufficient_data":
    default:
      return "na";
  }
}

function mapAssetType(assetType: string): SecurityType {
  switch (assetType.toLowerCase()) {
    case "etf":
      return "ETF";
    case "reit":
      return "REIT";
    case "sukuk":
      return "Sukuk";
    default:
      return "Stock";
  }
}

function formatReviewDate(date: Date | null): string {
  if (!date) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminScreeningReportsPage() {
  await requireAdminRole("viewer");

  const rows = await db
    .select({
      id: screeningReports.id,
      publicId: screeningReports.publicId,
      version: screeningReports.version,
      status: screeningReports.status,
      result: screeningReports.result,
      reviewedBy: screeningReports.reviewedBy,
      reviewedAt: screeningReports.reviewedAt,
      symbol: securities.symbol,
      name: securities.name,
      assetType: securities.assetType,
      exchange: securities.exchange,
    })
    .from(screeningReports)
    .innerJoin(securities, eq(screeningReports.securityId, securities.id))
    .orderBy(desc(screeningReports.updatedAt));

  const now = Date.now();
  const initialReports: ScreeningReport[] = rows.map((row) => ({
    id: row.id,
    sym: row.symbol,
    name: row.name,
    type: mapAssetType(row.assetType),
    ex: row.exchange,
    st: mapStatus(row.status, row.result),
    res: mapResult(row.result, row.status),
    date: formatReviewDate(row.reviewedAt),
    days: row.reviewedAt
      ? Math.max(0, Math.floor((now - row.reviewedAt.getTime()) / 86400000))
      : null,
    by: row.reviewedBy ?? "Unassigned",
    v: row.version,
    pid: row.publicId,
    issues: [],
  }));

  const updateRequests = await getReportUpdateRequests();

  return (
    <>
      <ScreeningReportsClient initialReports={initialReports} />
      <section style={{ marginTop: "32px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "12px" }}>
          Update requests ({updateRequests.length})
        </h2>
        {updateRequests.length === 0 ? (
          <p style={{ color: "#666", fontSize: "14px" }}>
            No update requests yet.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "14px",
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid #e5e7eb",
                    textAlign: "left",
                  }}
                >
                  <th style={{ padding: "8px 12px" }}>Report</th>
                  <th style={{ padding: "8px 12px" }}>Reason</th>
                  <th style={{ padding: "8px 12px" }}>Note</th>
                  <th style={{ padding: "8px 12px" }}>Requested</th>
                </tr>
              </thead>
              <tbody>
                {updateRequests.map((req) => {
                  const fields = req.changedFields as Record<
                    string,
                    { after?: string }
                  > | null;
                  const reason = fields?.reason?.after ?? "—";
                  const note = fields?.note?.after ?? "—";
                  return (
                    <tr
                      key={req.id}
                      style={{ borderBottom: "1px solid #f3f4f6" }}
                    >
                      <td
                        style={{ padding: "8px 12px", fontFamily: "monospace" }}
                      >
                        {req.publicId}
                      </td>
                      <td style={{ padding: "8px 12px" }}>{reason}</td>
                      <td style={{ padding: "8px 12px" }}>{note}</td>
                      <td style={{ padding: "8px 12px" }}>
                        {formatReviewDate(req.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
