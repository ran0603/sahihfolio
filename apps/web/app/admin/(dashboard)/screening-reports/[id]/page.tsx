import { notFound } from "next/navigation";
import {
  db,
  screeningMethodologies,
  screeningReports,
  securities,
} from "@sahihfolio/database";
import { and, desc, eq } from "drizzle-orm";
import { requireAdminRole } from "src/lib/auth/require-admin-role";
import ReportEditContent from "./report-edit-content";

export const dynamic = "force-dynamic";

function formatDate(d: Date | null): string | null {
  if (!d) return null;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminScreeningReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminRole("viewer");
  const { id } = await params;

  const [row] = await db
    .select({
      id: screeningReports.id,
      publicId: screeningReports.publicId,
      securityId: screeningReports.securityId,
      methodologyId: screeningReports.methodologyId,
      version: screeningReports.version,
      status: screeningReports.status,
      result: screeningReports.result,
      summaryExplanation: screeningReports.summaryExplanation,
      dataPeriod: screeningReports.dataPeriod,
      businessActivity: screeningReports.businessActivity,
      sources: screeningReports.sources,
      limitations: screeningReports.limitations,
      reviewedBy: screeningReports.reviewedBy,
      reviewedAt: screeningReports.reviewedAt,
      securitySymbol: securities.symbol,
      securityName: securities.name,
      securityExchange: securities.exchange,
      securityAssetType: securities.assetType,
      methodologyName: screeningMethodologies.name,
    })
    .from(screeningReports)
    .innerJoin(securities, eq(screeningReports.securityId, securities.id))
    .innerJoin(
      screeningMethodologies,
      eq(screeningReports.methodologyId, screeningMethodologies.id),
    )
    .where(eq(screeningReports.id, id))
    .limit(1);

  if (!row) {
    notFound();
  }

  const versionRows = await db
    .select({
      id: screeningReports.id,
      version: screeningReports.version,
      status: screeningReports.status,
      result: screeningReports.result,
      reviewedBy: screeningReports.reviewedBy,
      reviewedAt: screeningReports.reviewedAt,
    })
    .from(screeningReports)
    .where(
      and(
        eq(screeningReports.securityId, row.securityId),
        eq(screeningReports.methodologyId, row.methodologyId),
      ),
    )
    .orderBy(desc(screeningReports.version));

  return (
    <ReportEditContent
      report={{
        id: row.id,
        publicId: row.publicId,
        version: row.version,
        status: row.status,
        result: row.result,
        summaryExplanation: row.summaryExplanation,
        dataPeriodLabel: row.dataPeriod?.label ?? "",
        businessActivitySummary: row.businessActivity?.summary ?? "",
        reviewedBy: row.reviewedBy,
        reviewedAt: formatDate(row.reviewedAt),
        securitySymbol: row.securitySymbol,
        securityName: row.securityName,
        securityExchange: row.securityExchange,
        securityAssetType: row.securityAssetType,
        methodologyName: row.methodologyName,
        sources: row.sources ?? [],
        limitations: row.limitations ?? [],
      }}
      versions={versionRows.map((v) => ({
        id: v.id,
        version: v.version,
        status: v.status,
        result: v.result,
        reviewedBy: v.reviewedBy,
        reviewedAt: formatDate(v.reviewedAt),
      }))}
    />
  );
}
