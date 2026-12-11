import type { PublicReport } from "@sahihfolio/shared";
import { Badge, Card, DisclaimerBanner } from "@sahihfolio/ui";
import { getDateString } from "src/lib/date-utils";

const dash = "—";
function Missing({ children }: { children: React.ReactNode }) {
  return <p className="report-missing">Missing in draft: {children}</p>;
}

export function ReportView({
  report,
  mode,
}: {
  report: PublicReport;
  mode: "public" | "preview";
}) {
  const preview = mode === "preview";
  const ba = report.businessActivity;

  return (
    <article className="report" aria-labelledby="report-title">
      <header>
        <h1 id="report-title">{report.security.name}</h1>
        <p>
          {report.security.symbol} · {report.security.exchange} ·{" "}
          {report.security.assetType} · {report.security.countryCode}
        </p>
        <dl>
          <dt>Methodology</dt>
          <dd>{report.methodology.name}</dd>
          <dt>Data period</dt>
          <dd>{report.dataPeriod.label ?? dash}</dd>
          <dt>Last reviewed</dt>
          <dd>{report.reviewedAt ? getDateString(report.reviewedAt) : dash}</dd>
          <dt>Version</dt>
          <dd>v{report.version}</dd>
        </dl>
      </header>

      {report.isStale && (
        <p role="note">
          This report was last reviewed on{" "}
          {report.reviewedAt ? getDateString(report.reviewedAt) : dash}.
          Screening inputs and methodologies can change.
        </p>
      )}

      <section aria-labelledby="ba-h">
        <h2 id="ba-h">Business activity</h2>
        {ba.summary ? (
          <>
            <p>{ba.summary}</p>
            {ba.nonPermissibleRevenuePercent !== undefined && (
              <p>
                Estimated non-permissible revenue:{" "}
                {ba.nonPermissibleRevenuePercent}%
                {ba.calculationBasis ? ` · Basis: ${ba.calculationBasis}` : ""}
              </p>
            )}
            {!!ba.nonPermissibleActivities?.length && (
              <ul>
                {ba.nonPermissibleActivities.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </>
        ) : preview ? (
          <Missing>business-activity summary</Missing>
        ) : null}
      </section>

      <section aria-labelledby="fr-h">
        <h2 id="fr-h">Financial ratios</h2>
        {report.financialRatios.length ? (
          <table>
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
              {report.financialRatios.map((x) => (
                <tr key={x.key}>
                  <th scope="row">{x.label}</th>
                  <td>
                    {x.value ?? dash}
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
        ) : preview ? (
          <Missing>calculated ratios</Missing>
        ) : null}
      </section>

      <section aria-labelledby="ev-h">
        <h2 id="ev-h">Evidence and sources</h2>
        {report.sources.length ? (
          report.sources.map((s) => (
            <Card key={s.url}>
              <h3>{s.label}</h3>
              <p>
                {s.sourceType.replace(/_/g, " ")} · Retrieved{" "}
                {s.retrievedAt ? getDateString(s.retrievedAt) : dash} ·
                Confidence: {s.confidence ?? dash}
              </p>
              <p>
                Reviewed by {report.reviewedBy ?? dash} on{" "}
                {report.reviewedAt ? getDateString(report.reviewedAt) : dash}
              </p>
              <a href={s.url} rel="noopener noreferrer" target="_blank">
                View source
              </a>
            </Card>
          ))
        ) : preview ? (
          <Missing>at least one source</Missing>
        ) : null}
      </section>

      <section aria-labelledby="lim-h">
        <h2 id="lim-h">Limitations</h2>
        <ul>
          {report.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>

      <section aria-label="Report actions">
        {/* Save, copy link, request update; inert in preview */}
        <button type="button" disabled={preview}>
          Save report
        </button>
        <button type="button" disabled={preview}>
          Copy link
        </button>
        <button type="button" disabled={preview}>
          Request update
        </button>
      </section>
    </article>
  );
}
