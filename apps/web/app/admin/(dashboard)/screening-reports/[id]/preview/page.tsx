import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getReportPreview } from "@/lib/reports/get-report-preview";
import { ReportView } from "../report-view";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ viewport?: string }>;
}) {
  const { id } = await params;
  const { viewport = "desktop" } = await searchParams;
  const data = await getReportPreview(id);
  if (!data) notFound();

  const { view, readiness } = data;
  const base = `/admin/screening-reports/${id}`;

  return (
    <>
      <div role="status" className="preview-bar">
        <strong>Preview</strong> ·{" "}
        {view.status === "published" ? "Published version" : "Not published"}
        {readiness.ready
          ? " · Ready to publish"
          : ` · ${readiness.issues.length} item(s) to fix before publishing`}
        <nav aria-label="Preview options">
          <Link
            href={`${base}/preview?viewport=desktop`}
            aria-current={viewport === "desktop"}
          >
            Desktop
          </Link>
          <Link
            href={`${base}/preview?viewport=mobile`}
            aria-current={viewport === "mobile"}
          >
            Mobile
          </Link>
          <Link href={`${base}?step=review`}>Back to editor</Link>
        </nav>
      </div>

      <div
        className={
          viewport === "mobile"
            ? "preview-frame preview-frame--mobile"
            : "preview-frame"
        }
      >
        <ReportView report={view} mode="preview" />
      </div>
    </>
  );
}
