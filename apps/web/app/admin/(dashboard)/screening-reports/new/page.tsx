import { db, screeningMethodologies, securities } from "@sahihfolio/database";
import { asc, eq } from "drizzle-orm";
import { requireAdminRole } from "src/lib/auth/require-admin-role";
import ReportNewContent from "./report-new-content";

export const dynamic = "force-dynamic";

export default async function NewScreeningReportPage() {
  await requireAdminRole("editor");

  const [secRows, methRows] = await Promise.all([
    db
      .select({
        id: securities.id,
        symbol: securities.symbol,
        name: securities.name,
        assetType: securities.assetType,
        exchange: securities.exchange,
      })
      .from(securities)
      .orderBy(asc(securities.symbol)),
    db
      .select({
        id: screeningMethodologies.id,
        name: screeningMethodologies.name,
        slug: screeningMethodologies.slug,
        description: screeningMethodologies.description,
      })
      .from(screeningMethodologies)
      .where(eq(screeningMethodologies.status, "published"))
      .orderBy(asc(screeningMethodologies.name)),
  ]);

  return (
    <ReportNewContent securities={secRows} methodologies={methRows} />
  );
}
