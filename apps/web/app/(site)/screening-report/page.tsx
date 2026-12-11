import "./screening.css";
import {
  CircleCheck,
  Info,
  Clock,
  Link2,
  Minus,
  Briefcase,
  Percent,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";
import { BrowseReports } from "./components/BrowseReports";
import { HeroSearch } from "./components/HeroSearch";
import { RequestSecurityForm } from "./components/RequestSecurityForm";
import { getAllReports } from "src/lib/reports/actions";
import { toPublicReport } from "@sahihfolio/shared";

const REPORT_COVERS = [
  {
    icon: SlidersHorizontal,
    title: "Methodology",
    description:
      "Which published criteria were applied, and a link to the rules.",
  },
  {
    icon: Briefcase,
    title: "Business activity",
    description:
      "What the company does, and the share of revenue from non-permissible activities.",
  },
  {
    icon: Percent,
    title: "Financial ratios",
    description:
      "Each ratio with its formula, inputs, threshold and result. Nothing is hidden behind a score.",
  },
  {
    icon: Link2,
    title: "Evidence and sources",
    description:
      "Every material claim links to its source, with retrieved and reviewed dates.",
  },
  {
    icon: TriangleAlert,
    title: "Limitations",
    description:
      "What the data period doesn’t cover and where methodologies differ.",
  },
  {
    icon: Clock,
    title: "Review date",
    description:
      "When it was last reviewed, by whom, and which version you’re reading.",
  },
] as const;

const SAMPLE_RATIOS = [
  {
    name: "Interest-bearing debt ÷ total assets",
    figure: "12.4%",
    threshold: "≤ 30%",
  },
  {
    name: "Non-permissible income",
    figure: "1.8%",
    threshold: "≤ 5%",
  },
  {
    name: "Interest-bearing securities ÷ total assets",
    figure: "3.1%",
    threshold: "≤ 30%",
  },
] as const;

const STATUS_ITEMS = [
  {
    badgeClass: "badge b-pos lg",
    icon: CircleCheck,
    label: "Meets selected criteria",
    description:
      "The published criteria of the selected methodology are met, based on the reviewed data. It isn’t a ruling, and the report shows the inputs so you can check them.",
  },
  {
    badgeClass: "badge b-warn lg",
    icon: TriangleAlert,
    label: "Does not meet selected criteria",
    description:
      "One or more criteria of the selected methodology aren’t met. The report names which one and shows the figures.",
  },
  {
    badgeClass: "badge b-sand lg",
    icon: Info,
    label: "Varies by methodology",
    description:
      "The result differs depending on the methodology. The report explains where they diverge.",
  },
  {
    badgeClass: "badge b-neutral lg",
    icon: Minus,
    label: "Insufficient verified data",
    description:
      "Required inputs are missing or unreliable, so we don’t publish a result. The report says what is missing.",
  },
  {
    badgeClass: "badge b-mist lg",
    icon: Clock,
    label: "Under review",
    description:
      "A new assessment is being prepared. Treat any earlier result as out of date.",
  },
  {
    badgeClass: "badge b-mist lg",
    icon: Minus,
    label: "Archived",
    description:
      "We no longer maintain this report. It stays available for reference.",
  },
] as const;

const METHODOLOGY_THRESHOLDS = [
  { label: "Non-permissible income", value: "≤ 5%" },
  { label: "Interest-bearing debt", value: "≤ 30%" },
  { label: "Interest-bearing securities", value: "≤ 30%" },
] as const;

export default async function ScreeningReportPage() {
  const reports = await getAllReports();
  const publicReports = reports.map((report) =>
    toPublicReport(report, report.security, report.methodology),
  );

  return (
    <main>
      <div className="wrap" data-view="">
        <div className="srp">
          <HeroSearch publicReports={publicReports} />
          <BrowseReports publicReports={publicReports} />
          <section data-m="contents" className="">
            <div className="sec-h">
              <div>
                <h2>What every report includes</h2>
                <p className="sec-n">
                  One security per report, with the working shown so you can
                  check it.
                </p>
              </div>
            </div>
            <div className="cgrid">
              {REPORT_COVERS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="citem">
                    <div className="tile">
                      <Icon
                        className="ic"
                        size={22}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                );
              })}
            </div>
            <div className="sample">
              <div className="sample-h">
                <div>
                  <b>Example ratio table</b>
                  <span className="sub">
                    Example Corp · AAOIFI-aligned · FY2025 annual report
                  </span>
                </div>
                <span className="badge b-neutral">Sample data</span>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="rt">
                  <thead>
                    <tr>
                      <th scope="col">Ratio</th>
                      <th scope="col" className="n">
                        Figure
                      </th>
                      <th scope="col" className="n">
                        Threshold
                      </th>
                      <th scope="col">Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SAMPLE_RATIOS.map((ratio) => (
                      <tr key={ratio.name}>
                        <th scope="row" style={{ fontWeight: 500 }}>
                          {ratio.name}
                        </th>
                        <td className="n">{ratio.figure}</td>
                        <td className="n">{ratio.threshold}</td>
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
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sample-f">
                <Info
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <p className="fine" style={{ margin: 0 }}>
                  Preview only. The full report includes the denominator basis,
                  line-item inputs, source filings and version history.
                </p>
              </div>
            </div>
          </section>
          <section data-m="legend" className="">
            <div className="sec-h">
              <div>
                <h2>How to read the result labels</h2>
                <p className="sec-n">
                  Six labels, and none of them says “halal” or “haram”.
                </p>
              </div>
            </div>
            <div className="leg">
              {STATUS_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="leg-r">
                    <div>
                      <span className={item.badgeClass}>
                        <Icon
                          className="ic"
                          size={14}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {item.label}
                      </span>
                    </div>
                    <p>{item.description}</p>
                  </div>
                );
              })}
            </div>
            <p className="leg-n">
              <Info
                className="ic"
                size={18}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>
                A label describes one security under one methodology on one
                date. It isn’t a personal religious ruling. Verify the latest
                guidance before acting.
              </span>
            </p>
          </section>
          <section data-m="method" className="card2">
            <div className="mgrid">
              <div>
                <h3>One methodology at launch</h3>
                <p style={{ margin: 0 }}>
                  Reports use an <b>AAOIFI-aligned</b> methodology. Other
                  methodologies can reach different results, and we’ll add them
                  one at a time and say so on each report.
                </p>
                <div className="m-meta">
                  <span>
                    <Clock
                      className="ic"
                      size={14}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Reviewed 1 Oct 2026
                  </span>
                  <span>
                    <Link2
                      className="ic"
                      size={14}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <a href="#" data-act="read-method">
                      Read the full methodology
                    </a>
                  </span>
                </div>
              </div>
              <div>
                <p className="fine" style={{ margin: "0 0 10px" }}>
                  Criteria as applied in the sample reports
                </p>
                <ul className="thr">
                  {METHODOLOGY_THRESHOLDS.map((item) => (
                    <li key={item.label}>
                      <span>{item.label}</span>
                      <b>{item.value}</b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
          <RequestSecurityForm />
          <section data-m="disc" className="disc">
            <Info
              className="ic"
              size={20}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <div>
              <strong>Informational research, not a ruling or advice</strong>
              <p>
                Sahihfolio publishes structured screening information based on
                stated methodologies and public filings. It is not a personal
                fatwa, religious ruling, or financial, legal or investment
                advice. Consult a qualified scholar and a licensed adviser
                before making decisions.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
