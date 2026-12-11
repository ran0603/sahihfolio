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
import { getPublicPublishedReport } from "src/lib/reports/actions";
import Link from "next/link";
import { ScreeningResult, Source, toPublicReport } from "@sahihfolio/shared";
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
        <div className="rp-actions">
          <button
            type="button"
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
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            data-act="copy"
          >
            <Copy
              className="ic"
              size={18}
              strokeWidth={1.5}
              aria-hidden="true"
            />{" "}
            Copy link
          </button>
          <button
            type="button"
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
          </button>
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
                  <tr className="">
                    <th scope="row">Non-permissible income</th>
                    <td className="n">1.8%</td>
                    <td className="n">≤ 5%</td>
                    <td>
                      <span className="badge b-pos">
                        <CircleCheck
                          className="ic"
                          size={14}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        Pass
                      </span>
                    </td>
                  </tr>
                  <tr className="">
                    <th scope="row">Interest-bearing debt ÷ total assets</th>
                    <td className="n">12.4%</td>
                    <td className="n">≤ 30%</td>
                    <td>
                      <span className="badge b-pos">
                        <CircleCheck
                          className="ic"
                          size={14}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        Pass
                      </span>
                    </td>
                  </tr>
                  <tr className="">
                    <th scope="row">
                      Interest-bearing securities ÷ total assets
                    </th>
                    <td className="n">3.1%</td>
                    <td className="n">≤ 30%</td>
                    <td>
                      <span className="badge b-pos">
                        <CircleCheck
                          className="ic"
                          size={14}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        Pass
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="acts">
              <details className="wk" data-wk="np">
                <summary>Show working: Non-permissible income</summary>
                <div className="wk-b">
                  <p>Formula</p>
                  <span className="f">
                    Non-permissible revenue ÷ total revenue
                  </span>
                  <dl>
                    <dt>Non-permissible revenue</dt>
                    <dd>USD 742 million</dd>
                    <dt>Total revenue</dt>
                    <dd>USD 41,200 million</dd>
                    <dt>Result</dt>
                    <dd>1.8%</dd>
                    <dt>Threshold</dt>
                    <dd>≤ 5%</dd>
                  </dl>
                </div>
              </details>
              <details className="wk" data-wk="debt">
                <summary>
                  Show working: Interest-bearing debt ÷ total assets
                </summary>
                <div className="wk-b">
                  <p>Formula</p>
                  <span className="f">
                    Interest-bearing debt ÷ total assets
                  </span>
                  <dl>
                    <dt>Interest-bearing debt</dt>
                    <dd>USD 9,300 million</dd>
                    <dt>Total assets</dt>
                    <dd>USD 75,000 million</dd>
                    <dt>Result</dt>
                    <dd>12.4%</dd>
                    <dt>Threshold</dt>
                    <dd>≤ 30%</dd>
                  </dl>
                </div>
              </details>
              <details className="wk" data-wk="sec">
                <summary>
                  Show working: Interest-bearing securities ÷ total assets
                </summary>
                <div className="wk-b">
                  <p>Formula</p>
                  <span className="f">
                    Interest-bearing securities ÷ total assets
                  </span>
                  <dl>
                    <dt>Interest-bearing securities</dt>
                    <dd>USD 2,325 million</dd>
                    <dt>Total assets</dt>
                    <dd>USD 75,000 million</dd>
                    <dt>Result</dt>
                    <dd>3.1%</dd>
                    <dt>Threshold</dt>
                    <dd>≤ 30%</dd>
                  </dl>
                </div>
              </details>
            </div>
          </section>
          <section data-m="evidence" className="card2">
            <h2>Evidence and sources</h2>
            <p>
              Every material claim in this report comes from a source below.
            </p>
            <div className="srcs">
              <div className="srcc">
                <div className="h">
                  <b>FY2025 annual report</b>
                  <span className="bd">
                    <span className="badge b-info">Annual report</span>
                    <span className="badge b-pos">High confidence</span>
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Retrieved</dt>
                    <dd>12 Sep 2026</dd>
                  </div>
                  <div>
                    <dt>Reviewed</dt>
                    <dd>1 Oct 2026</dd>
                  </div>
                  <div>
                    <dt>Reviewer</dt>
                    <dd>Razan</dd>
                  </div>
                </dl>
                <a
                  className="ext"
                  href="#"
                  data-act="source"
                  data-n="FY2025 annual report"
                >
                  Open source (page 42){" "}
                  <ExternalLink
                    className="ic"
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </a>
              </div>
              <div className="srcc">
                <div className="h">
                  <b>AAOIFI Shariah Standard No. 21 (financial paper)</b>
                  <span className="bd">
                    <span className="badge b-info">Scholarly body</span>
                    <span className="badge b-pos">High confidence</span>
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Retrieved</dt>
                    <dd>1 Sep 2026</dd>
                  </div>
                  <div>
                    <dt>Reviewed</dt>
                    <dd>1 Oct 2026</dd>
                  </div>
                  <div>
                    <dt>Reviewer</dt>
                    <dd>Razan</dd>
                  </div>
                </dl>
                <a
                  className="ext"
                  href="#"
                  data-act="source"
                  data-n="AAOIFI Shariah Standard No. 21 (financial paper)"
                >
                  Open source{" "}
                  <ExternalLink
                    className="ic"
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </a>
              </div>
              <div className="srcc">
                <div className="h">
                  <b>FY2025 Form 10-K filing</b>
                  <span className="bd">
                    <span className="badge b-info">Exchange filing</span>
                    <span className="badge b-info">Medium confidence</span>
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Retrieved</dt>
                    <dd>12 Sep 2026</dd>
                  </div>
                  <div>
                    <dt>Reviewed</dt>
                    <dd>1 Oct 2026</dd>
                  </div>
                  <div>
                    <dt>Reviewer</dt>
                    <dd>Razan</dd>
                  </div>
                </dl>
                <a
                  className="ext"
                  href="#"
                  data-act="source"
                  data-n="FY2025 Form 10-K filing"
                >
                  Open source{" "}
                  <ExternalLink
                    className="ic"
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </section>
          <section data-m="limits" className="card2">
            <h2>Limitations</h2>
            <p className="lim-h">ALWAYS TRUE</p>
            <ul className="lim">
              <li>Data is based on the stated reporting period.</li>
              <li>
                Screening methodologies differ, so the same company can get
                different results under another one.
              </li>
              <li>
                Corporate actions, acquisitions and new disclosures can change a
                result.
              </li>
              <li>A screening result is not a personal religious ruling.</li>
              <li>
                Verify the latest provider or scholarly guidance before acting.
              </li>
            </ul>
          </section>
          <section data-m="request" className="card2 req">
            <h3>Something out of date or wrong?</h3>
            <p>
              Tell us and we’ll review this report. We don’t change a result
              without evidence, so updates aren’t instant.
            </p>

            <form className="req-f" noValidate>
              <div className="fld">
                <span className="lbl" id="p9-rl">
                  Reason
                </span>
                <div
                  className="chips "
                  role="radiogroup"
                  aria-labelledby="p9-rl"
                >
                  <label className="rchip">
                    <input
                      type="radio"
                      name="p9-reason"
                      data-ur=""
                      value="A newer filing is available"
                    />
                    <span>
                      <Check
                        className="ic"
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      A newer filing is available
                    </span>
                  </label>
                  <label className="rchip">
                    <input
                      type="radio"
                      name="p9-reason"
                      data-ur=""
                      value="I think something is wrong"
                    />
                    <span>
                      <Check
                        className="ic"
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      I think something is wrong
                    </span>
                  </label>
                  <label className="rchip">
                    <input
                      type="radio"
                      name="p9-reason"
                      data-ur=""
                      value="Something is missing"
                    />
                    <span>
                      <Check
                        className="ic"
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      Something is missing
                    </span>
                  </label>
                  <label className="rchip">
                    <input
                      type="radio"
                      name="p9-reason"
                      data-ur=""
                      value="Other"
                    />
                    <span>
                      <Check
                        className="ic"
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      Other
                    </span>
                  </label>
                </div>
                <p
                  className="fmsg err"
                  id="p9-re"
                  data-se=""
                  role="alert"
                  hidden
                >
                  <TriangleAlert
                    className="ic"
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  Choose a reason so we know where to look.
                </p>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor="p9-rn">
                  What should we look at?{" "}
                  <span className="opt">(optional)</span>
                </label>
                <textarea
                  id="p9-rn"
                  className="ta req-note "
                  placeholder="For example, a link to a newer filing"
                ></textarea>
                <div className="cnt ">
                  <span
                    className="fmsg err"
                    data-nm=""
                    role="alert"
                    style={{
                      margin: 0,
                    }}
                    hidden
                  >
                    <TriangleAlert
                      className="ic"
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Keep it to 500 characters or fewer.
                  </span>
                  <span className="cn">0/500</span>
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  marginTop: "18px",
                }}
              >
                Request an update
              </button>
              <p className="fine" style={{ margin: "12px 0 0" }}>
                No email needed. We store the reason, your note and the report
                it refers to.
              </p>
            </form>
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
          <section data-m="save" className="card2 save">
            <h3>Save this report</h3>
            <p className="save-p">
              We’ll email you a link to the Example Corp report. You can read it
              without saving.
            </p>

            <form className="save-form" noValidate>
              <label className="lbl" htmlFor="p9-em">
                Email address
              </label>
              <input
                id="p9-em"
                className="inp save-em "
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value=""
              />
              <p className="fmsg err" data-se="" role="alert" hidden>
                <TriangleAlert
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Enter a valid email address, for example you@example.com.
              </p>
              <label className="chk ">
                <input className="rin save-cb" type="checkbox" />
                <span>
                  I agree to receive this email from Sahihfolio. I can
                  unsubscribe at any time.
                </span>
              </label>
              <p className="fmsg err" data-se="" role="alert" hidden>
                <TriangleAlert
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Confirm that you agree to receive the email to continue.
              </p>
              <button
                type="submit"
                className="btn btn-primary full"
                style={{ marginTop: "16px" }}
              >
                Email me this report
              </button>
            </form>
            <p className="fine" style={{ margin: "12px 0 0" }}>
              No account needed. We store your email and the report reference.
            </p>
          </section>
          <section data-m="share" className="card2 share">
            <h3>Share this report</h3>
            <label className="lbl" htmlFor="p9-lk">
              Link
            </label>
            <div className="row">
              <input
                id="p9-lk"
                className="inp share-lk"
                readOnly
                value="sahihfolio.com/screening-report/exmp-aaoifi-2026-10"
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                data-act="copy"
                style={{ height: "48px" }}
              >
                <Copy
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />{" "}
                Copy
              </button>
            </div>

            <div className="quote">
              “I read a sourced Shariah-screening report for Example Corp on
              Sahihfolio.”
            </div>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                data-act="share-summary"
              >
                <Share2
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />{" "}
                Share summary
              </button>
            </div>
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
              <dd>exmp-aaoifi-2026-10</dd>
              <dt>Version</dt>
              <dd>v3</dd>
              <dt>Last reviewed</dt>
              <dd>1 Oct 2026</dd>
              <dt>Reviewed by</dt>
              <dd>Razan</dd>
              <dt>ISIN</dt>
              <dd>US0000000011</dd>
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
                Version history (3)
              </summary>
              <div className="wk-b">
                <p className="fine">
                  The same link always shows the latest version. Earlier
                  versions are kept for audit.
                </p>
                <ul className="hist">
                  <li>
                    <b>v3</b>
                    <span>1 Oct 2026 · Updated for FY2025 filing</span>
                  </li>
                  <li>
                    <b>v2</b>
                    <span>3 Jul 2026 · Corrected debt definition</span>
                  </li>
                  <li>
                    <b>v1</b>
                    <span>10 Apr 2026 · First published</span>
                  </li>
                </ul>
              </div>
            </details>
            <p style={{ margin: "0" }}>
              <a href="#" data-act="method">
                How we review reports
              </a>
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
