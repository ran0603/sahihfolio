import Link from "next/link";
import { getReportReview } from "@/lib/reports/get-report-review";
import type { ReadinessIssue } from "@sahihfolio/shared";

export async function ReviewStep({ id }: { id: string }) {
  const data = await getReportReview(id);
  if (!data) return null;
  const { report, methodology, readiness } = data;

  return (
    <section aria-labelledby="review-h">
      <h2 id="review-h">Review before publishing</h2>

      <table>
        <caption>Calculated ratios ({methodology.name})</caption>
        <thead>
          <tr>
            <th>Ratio</th>
            <th>Value</th>
            <th>Threshold</th>
            <th>Formula</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {(report.financialRatios as any[]).map((x) => (
            <tr key={x.key}>
              <th scope="row">{x.label}</th>
              <td>
                {x.value ?? "—"}
                {x.unit === "percent" ? "%" : ""}
              </td>
              <td>
                ≤ {x.threshold}
                {x.unit === "percent" ? "%" : ""}
              </td>
              <td>{x.formula}</td>
              <td>
                {x.passes === undefined
                  ? "Insufficient data"
                  : x.passes
                    ? "Pass"
                    : "Does not pass"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {readiness.proposed && (
        <p>
          Calculated result: <strong>{readiness.proposed.result}</strong> ·
          Stored result: {report.result}
        </p>
      )}

      {readiness.ready ? (
        <p role="status">All required fields are complete.</p>
      ) : (
        <div role="alert">
          <h3>{readiness.issues.length} item(s) to fix before publishing</h3>
          <ul>
            {readiness.issues.map((i: ReadinessIssue, n) => (
              <li key={n}>
                <Link href={`/admin/screening-reports/${id}?step=${i.step}`}>
                  {i.message}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* publish button wires to publishReport in the next subtask; disabled until ready */}
      <button type="button" disabled={!readiness.ready}>
        Publish
      </button>
    </section>
  );
}
