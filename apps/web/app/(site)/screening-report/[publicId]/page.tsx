import "./screening-byid.css";
import {
  ArrowLeft,
  Check,
  CircleCheck,
  Clock,
  Copy,
  ExternalLink,
  History,
  Info,
  Mail,
  Minus,
  Pencil,
  Share2,
  TriangleAlert,
} from "lucide-react";
import {
  getPublicPublishedReport,
  getPublicReportVersions,
} from "src/lib/reports/actions";
import Link from "next/link";
import { ScreeningResult, Source, toPublicReport } from "@sahihfolio/shared";
import { RequestUpdateForm } from "./request-update-form";
import { SaveReportForm } from "./save-report-form";
import { CopyLinkButton, ShareReportCard } from "./share-report-card";
import { getDateString } from "src/lib/date-utils";
import { ST } from "node_modules/next/dist/shared/lib/utils";

const STATUS_ITEMS: Record<
  string,
  { badgeClass: string; icon: any; label: string; description: string }
> = {
  screened_compliant: {
    badgeClass: "badge b-pos lg",
    icon: CircleCheck,
    label: "Meets selected criteria",
    description:
      "The published criteria of the selected methodology are met, based on the reviewed data. It isn’t a ruling, and the report shows the inputs so you can check them.",
  },
  screened_non_compliant: {
    badgeClass: "badge b-warn lg",
    icon: TriangleAlert,
    label: "Does not meet selected criteria",
    description:
      "One or more criteria of the selected methodology aren’t met. The report names which one and shows the figures.",
  },
  methodology_dependent: {
    badgeClass: "badge b-sand lg",
    icon: Info,
    label: "Varies by methodology",
    description:
      "The result differs depending on the methodology. The report explains where they diverge.",
  },
  insufficient_data: {
    badgeClass: "badge b-neutral lg",
    icon: Minus,
    label: "Insufficient verified data",
    description:
      "Required inputs are missing or unreliable, so we don’t publish a result. The report says what is missing.",
  },
  under_review: {
    badgeClass: "badge b-mist lg",
    icon: Clock,
    label: "Under review",
    description:
      "A new assessment is being prepared. Treat any earlier result as out of date.",
  },
  archived: {
    badgeClass: "badge b-mist lg",
    icon: Minus,
    label: "Archived",
    description:
      "We no longer maintain this report. It stays available for reference.",
  },
} as const;

function BadgeResult({ result }: { result: ScreeningResult | string }) {
  const item = STATUS_ITEMS[result] ?? STATUS_ITEMS["insufficient_data"];
  const { badgeClass, icon: Icon, label } = item;
  return (
    <span className={badgeClass}>
      <Icon className="ic" size={14} strokeWidth={1.5} aria-hidden="true" />
      {label}
    </span>
  );
}

export default async function ScreeningReportByIdPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;

  const report = await getPublicPublishedReport(publicId);
  const versions = await getPublicReportVersions(report.id);
  const publicReport = toPublicReport(
    report,
    report.security,
    report.methodology,
  );

  return (
    <div className="wrap" data-view="">
      <Link className="crumb" href="/screening-report" data-act="to-search">
        <ArrowLeft
          className="ic"
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
        />{" "}
        Screening search
      </Link>
      <section data-m="head" className="rp-head">
        <h1 tabIndex={-1}>{publicReport.security.name}</h1>
        <p className="rp-sub">
          {publicReport.security.symbol} · {publicReport.security.exchange} ·{" "}
          {publicReport.security.assetType} ·{" "}
          {publicReport.security.countryCode}
        </p>
        <div className="rp-badges">
          <BadgeResult result={publicReport.result} />
          {publicReport.isStale && (
            <span className="badge b-warn lg">
              <TriangleAlert
                className="ic"
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Needs review
            </span>
          )}
          <span className="badge b-neutral lg">
            {publicReport.status} · v{publicReport.version}
          </span>
        </div>
        <dl className="rp-meta">
          <div>
            <dt>Methodology</dt>
            <dd>{`${publicReport.methodology?.slug === "aaoifi" ? "AAOIFI-aligned" : "Result differs by methodology"}`}</dd>
          </div>
          <div>
            <dt>Data period</dt>
            <dd>{publicReport.dataPeriod.label}</dd>
          </div>
          <div>
            <dt>Last reviewed</dt>
            <dd>
              {publicReport.reviewedAt
                ? getDateString(publicReport.reviewedAt)
                : "-"}
            </dd>
          </div>
          <div>
            <dt>Sector</dt>
            <dd>{publicReport.security.sector}</dd>
          </div>
        </dl>
        {publicReport.isStale && (
          <div className="fmsg err" role="alert" style={{ marginTop: "12px" }}>
            <TriangleAlert
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>
              This report is past its review window and may not reflect the
              latest financial filings.
            </span>
          </div>
        )}
        <div className="rp-actions">
          <Link
            href="#save-report"
            className="btn btn-primary btn-sm"
            data-act="goto"
            data-t="save"
          >
            <Mail
              className="ic"
              size={18}
              strokeWidth={1.5}
              aria-hidden="true"
            />{" "}
            Save by email
          </Link>
          <CopyLinkButton publicId={publicId} />
          <Link
            href="#request-update"
            className="btn btn-ghost btn-sm"
            data-act="goto"
            data-t="request"
          >
            <Pencil
              className="ic"
              size={18}
              strokeWidth={1.5}
              aria-hidden="true"
            />{" "}
            Request an update
          </Link>
        </div>
      </section>
      <div className="rp-grid">
        <div className="rp-main">
          <section data-m="notice" className="notices" hidden></section>
          <section data-m="summary" className="card2">
            <h2>Summary</h2>
            <p className="lead">{publicReport.summaryExplanation}</p>
          </section>
          <section data-m="result" className="card2">
            <div
              className={`rp-result b-${publicReport.resultTone}`}
              style={{
                borderLeft: "4px solid var(--c)",
                borderRadius: 0,
                margin: "-24px -28px",
                padding: "24px 28px",
              }}
            >
              <h2>Result</h2>
              <div className="top">
                <BadgeResult result={publicReport.result} />
              </div>
              <p className="why">
                {STATUS_ITEMS[publicReport.result]?.description ||
                  STATUS_ITEMS["insufficient_data"].description}
              </p>
              <dl className="rp-kv">
                <div>
                  <dt>Methodology</dt>
                  <dd>
                    {publicReport.methodology?.slug === "aaoifi"
                      ? "AAOIFI-aligned"
                      : "Result differs by methodology"}
                    <br />
                    <Link href="/methodology" data-act="method">
                      Read the rules
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt>Data period</dt>
                  <dd>{publicReport.dataPeriod.label}</dd>
                </div>
                <div>
                  <dt>Source confidence</dt>
                  <dd>
                    <span className="badge b-pos">
                      {publicReport.sources[0].confidence ?? "-"}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Last reviewed</dt>
                  <dd>
                    {publicReport.reviewedAt
                      ? getDateString(publicReport.reviewedAt)
                      : "-"}
                    <br />
                    <span className="fine">by {publicReport.reviewedBy}</span>
                  </dd>
                </div>
              </dl>
            </div>
          </section>
          <section data-m="business" className="card2">
            <h2>Business activity</h2>
            <p>{publicReport.businessActivity.summary}</p>
            <div
              className="tbl-wrap"
              tabIndex={0}
              role="region"
              aria-label="Revenue segments. Scroll sideways if needed."
            >
              <table className="rp-t">
                <thead>
                  <tr>
                    <th scope="col">Segment</th>
                    <th scope="col" className="n">
                      Share of revenue
                    </th>
                    <th scope="col">Treatment</th>
                  </tr>
                </thead>
                <tbody>
                  {publicReport.businessActivity.segments?.map((segment) => (
                    <tr key={segment.name}>
                      <th scope="row">{segment.name}</th>
                      <td className="n">{segment.revenueSharePercent}%</td>
                      <td>
                        <span className={`badge b-${segment.treatment}`}>
                          {segment.treatment}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="expo">
              <div>
                <div className="lab">Estimated non-permissible revenue</div>
                <div className="big">
                  {publicReport.businessActivity.nonPermissibleRevenuePercent ??
                    0}
                  %
                </div>
              </div>
              <dl>
                <div>
                  <dt>Basis: </dt>
                  <dd>{publicReport.businessActivity.calculationBasis}</dd>
                </div>
                <div>
                  <dt>Source: </dt>
                  <dd>{publicReport.businessActivity.notes}</dd>
                </div>
                <div>
                  <dt>Reviewed: </dt>
                  <dd>
                    {publicReport.reviewedAt
                      ? getDateString(publicReport.reviewedAt)
                      : "-"}
                  </dd>
                </div>
                {publicReport.businessActivity.nonPermissibleActivities.length >
                  0 && (
                  <div>
                    <dt>Identified activities: </dt>
                    <dd>
                      {publicReport.businessActivity.nonPermissibleActivities.join(
                        "; ",
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
            {publicReport.businessActivity.notes && (
              <div className="edn">
                <div className="t">
                  <Pencil
                    className="ic"
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  Sahihfolio editorial note
                </div>
                <p>{publicReport.businessActivity.notes}</p>
              </div>
            )}
          </section>
          <section data-m="ratios" className="card2">
            <h2>Financial ratios</h2>
            <p>
              Each ratio shows its input, threshold and result. The working
              behind it is shown so you can check the arithmetic. Methodologies
              use different denominators.
            </p>
            <div
              className="tbl-wrap"
              tabIndex={0}
              role="region"
              aria-label="Financial ratios. Scroll sideways if needed."
            >
              <table className="rp-t">
                <thead>
                  <tr>
                    <th scope="col">Ratio</th>
                    <th scope="col" className="n">
                      Input
                    </th>
                    <th scope="col" className="n">
                      Threshold
                    </th>
                    <th scope="col">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {publicReport.financialRatios?.map((ratio) => (
                    <tr key={ratio.key} className={ratio.passes ? "" : "fail"}>
                      <th scope="row">{ratio.label}</th>
                      <td className="n">{ratio.value}%</td>
                      <td className="n"> ≤ {ratio.threshold}%</td>
                      <td>
                        <span
                          className={`badge ${ratio.passes ? "b-pos" : "b-warn"}`}
                        >
                          {ratio.passes ? (
                            <CircleCheck
                              className="ic"
                              size={14}
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                          ) : (
                            <TriangleAlert
                              className="ic"
                              size={14}
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                          )}
                          {ratio.passes ? "Pass" : "Does not meet"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="acts">
              {publicReport.financialRatios?.map((ratio) => (
                <details className="wk" data-wk={ratio.key} key={ratio.key}>
                  <summary>Show working: {ratio.label}</summary>
                  <div className="wk-b">
                    <p>Formula</p>
                    <span className="f">{ratio.formula}</span>
                    <dl>
                      <dt>Inputs</dt>
                      <dd>
                        {ratio.inputs &&
                          Object.entries(ratio.inputs).map(([label, value]) => (
                            <span key={label}>
                              {label}: {value}
                            </span>
                          ))}
                      </dd>
                      <dt>Total revenue</dt>
                      <dd>USD 41,200 million</dd>
                      <dt>Value</dt>
                      <dd>
                        {ratio.value} {ratio.unit}
                      </dd>
                      <dt>Threshold</dt>
                      <dd>
                        ≤ {ratio.threshold} {ratio.unit}
                      </dd>
                      <dt>Passes</dt>
                      <dd>{ratio.passes ? "Pass" : "Does not meet"}</dd>
                    </dl>
                  </div>
                </details>
              ))}
            </div>
          </section>
          <section data-m="evidence" className="card2">
            <h2>Evidence and sources</h2>
            <p>
              Every material claim in this report comes from a source below.
            </p>
            <div className="srcs">
              {publicReport.sources.map((source) => (
                <div className="srcc">
                  <div className="h">
                    <b>{source.label}</b>
                    <span className="bd">
                      <span className="badge b-info">{source.sourceType}</span>
                      <span className="badge b-pos">{source.confidence}</span>
                    </span>
                  </div>
                  <dl>
                    <div>
                      <dt>Retrieved</dt>
                      <dd>{getDateString(source.retrievedAt)}</dd>
                    </div>
                    <div>
                      <dt>Reviewed</dt>
                      <dd>{getDateString(publicReport.reviewedAt!)}</dd>
                    </div>
                    <div>
                      <dt>Reviewer</dt>
                      <dd>{publicReport.reviewedBy}</dd>
                    </div>
                  </dl>
                  <Link
                    className="ext"
                    href={source.url}
                    data-act="source"
                    data-n={source.label}
                  >
                    Open source{" "}
                    <ExternalLink
                      className="ic"
                      size={14}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              ))}
            </div>
          </section>
          <section data-m="limits" className="card2">
            <h2>Limitations</h2>
            <p className="lim-h">ALWAYS TRUE</p>
            <ul className="lim">
              {publicReport.limitations.map(
                (limitation: string, idx: number) => (
                  <li key={"limitations_" + idx}>{limitation}</li>
                ),
              )}
            </ul>
          </section>
          <section id="request-update" data-m="request" className="card2 req">
            <h3>Something out of date or wrong?</h3>
            <p>
              Tell us and we’ll review this report. We don’t change a result
              without evidence, so updates aren’t instant.
            </p>

            <RequestUpdateForm publicId={publicId} />
          </section>
          <section data-m="disc" className="disc">
            <Info
              className="ic"
              size={20}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <div>
              <b>Informational research, not a religious ruling</b>
              <p>
                Sahihfolio provides informational Shariah-screening research. It
                is not a religious ruling and not personalized investment, tax,
                legal, accounting or Shariah advice. A result describes one
                security under one methodology on one date and can change.
                Verify the latest guidance before making a decision.
              </p>
            </div>
          </section>
        </div>
        <aside className="rp-aside" aria-label="Contents, save and share">
          <section data-m="toc" className="card2 toc-c">
            <h3>On this page</h3>
            <ul className="toc">
              <li>
                <button type="button" data-act="goto" data-t="summary">
                  Summary
                </button>
              </li>
              <li>
                <button type="button" data-act="goto" data-t="result">
                  Result
                </button>
              </li>
              <li>
                <button type="button" data-act="goto" data-t="business">
                  Business activity
                </button>
              </li>
              <li>
                <button type="button" data-act="goto" data-t="ratios">
                  Financial ratios
                </button>
              </li>
              <li>
                <button type="button" data-act="goto" data-t="evidence">
                  Evidence and sources
                </button>
              </li>
              <li>
                <button type="button" data-act="goto" data-t="limits">
                  Limitations
                </button>
              </li>
              <li>
                <button type="button" data-act="goto" data-t="request">
                  Request an update
                </button>
              </li>
            </ul>
          </section>
          <section id="save-report" data-m="save" className="card2 save">
            <h3>Save this report</h3>
            <p className="save-p">
              We’ll email you a link to the Example Corp report. You can read it
              without saving.
            </p>

            <SaveReportForm
              publicId={publicId}
              companyName={publicReport.security?.name ?? "this"}
            />
            <p className="fine" style={{ margin: "12px 0 0" }}>
              No account needed. We store your email and the report reference.
            </p>
          </section>
          <ShareReportCard
            publicId={publicId}
            companyName={publicReport.security?.name ?? "this company"}
          />
          <section style={{ display: "none" }}>
            <p
              className="fine"
              style={{ display: "flex", gap: "8px", margin: "14px 0 0" }}
            >
              <Info
                className="ic"
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>
                The summary names the security and the report. It doesn’t state
                a result.
              </span>
            </p>
          </section>
          <section data-m="meta" className="card2">
            <h3>About this report</h3>
            <dl className="meta-l">
              <dt>Report ID</dt>
              <dd>{publicReport.publicId}</dd>
              <dt>Version</dt>
              <dd>v{publicReport.version}</dd>
              <dt>Last reviewed</dt>
              <dd>{getDateString(publicReport.reviewedAt!)}</dd>
              <dt>Reviewed by</dt>
              <dd>{publicReport.reviewedBy}</dd>
              <dt>ISIN</dt>
              <dd>{publicReport.security.isin}</dd>
            </dl>
            <details
              className="wk"
              data-wk="hist"
              style={{ marginBottom: "12px" }}
            >
              <summary>
                <History
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />{" "}
                Version history ({publicReport.version})
              </summary>
              <div className="wk-b">
                <p className="fine">
                  The same link always shows the latest version. Earlier
                  versions are kept for audit.
                </p>
                <ul className="hist">
                  {versions.length > 0 ? (
                    versions.map((v) => {
                      const summary =
                        typeof v.snapshot?.editorialNotes === "string" &&
                        v.snapshot.editorialNotes.trim().length > 0
                          ? v.snapshot.editorialNotes.trim()
                          : v.version === 1
                            ? "First published"
                            : "Published";
                      return (
                        <li key={v.id}>
                          <b>v{v.version}</b>
                          <span>
                            {getDateString(v.createdAt)} · {summary}
                          </span>
                        </li>
                      );
                    })
                  ) : (
                    <li>
                      <b>v{publicReport.version}</b>
                      <span>
                        {getDateString(report.publishedAt ?? report.updatedAt)}{" "}
                        · First published
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            </details>
            <p style={{ margin: "0" }}>
              <Link href="/methodology" data-act="method">
                How we review reports
              </Link>
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
