"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronRight,
  CircleCheck,
  Info,
  Minus,
  Search,
  TriangleAlert,
} from "lucide-react";
import { PublicReport } from "@sahihfolio/shared";
import { getDateString } from "src/lib/date-utils";
import { track } from "src/lib/analytics";
import { redirect } from "next/navigation";
// import Link from "next/link";

type PublishReport = {
  sym: string;
  name: string;
  meta: string;
  reviewMeta: string;
  ariaLabel: string;
  type: string;
  badges: Array<{ variant: BadgeVariant; label: string }>;
};

const SECURITY_TYPES = [
  { value: "all", label: "All" },
  { value: "stock", label: "Stocks" },
  { value: "etf", label: "ETFs" },
  { value: "reit", label: "REITs" },
] as const;

type BadgeVariant = "b-pos" | "b-warn" | "b-neutral" | "b-sand" | "b-mist";

function BadgeIcon({ variant }: { variant: BadgeVariant }) {
  switch (variant) {
    case "b-pos":
      return (
        <CircleCheck
          className="ic"
          size={14}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      );
    case "b-warn":
      return (
        <TriangleAlert
          className="ic"
          size={14}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      );
    case "b-neutral":
      return (
        <Minus className="ic" size={14} strokeWidth={1.5} aria-hidden="true" />
      );
    case "b-sand":
      return (
        <Info className="ic" size={14} strokeWidth={1.5} aria-hidden="true" />
      );
  }
}

export function HeroSearch({
  publicReports,
}: {
  publicReports: Array<PublicReport>;
}) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedSecurity, setSelectedSecurity] =
    useState<PublishReport | null>(null);

  const publishedReports = publicReports.map((publicReport) => ({
    publicId: publicReport.publicId,
    sym: publicReport.security.symbol,
    name: publicReport.security.name,
    meta: `${publicReport.security?.exchange} · ${publicReport.security?.countryCode} · ${publicReport.security?.assetType.toString().toUpperCase().replace("_", " ")}`,
    reviewMeta: `${publicReport.methodology?.slug === "aaoifi" ? "AAOIFI-aligned" : "Result differs by methodology"} · ${publicReport.dataPeriod.label}${publicReport.reviewedAt ? ` · Reviewed ${getDateString(publicReport.reviewedAt)}` : ""}`,
    ariaLabel: `${publicReport.security?.name} (${publicReport.security?.symbol}), ${publicReport.resultLabel}`,
    type: publicReport.security.assetType.toLowerCase().replaceAll("_", " "),
    badges: [
      {
        variant: `b-${publicReport.resultTone}` as BadgeVariant,
        label: `${publicReport.resultLabel}`,
      },
    ],
  }));

  const filteredReports =
    query.length !== 0
      ? publishedReports.filter(
          (report) =>
            (selectedType === "all" || report.type === selectedType) &&
            (report.sym.toLowerCase() === query.toLowerCase() ||
              report.name.toLowerCase().includes(query.toLowerCase()) ||
              report.meta.toLowerCase().includes(query.toLowerCase()) ||
              report.reviewMeta.toLowerCase().includes(query.toLowerCase())),
        )
      : [];

  const handleReportClick = (report: (typeof publishedReports)[0]) => {
    track("security_selected", {
      symbol: report.sym,
      asset_type: report.type,
      meta: report.meta,
      review_meta: report.reviewMeta,
    });

    redirect(`/screening-report/${report.publicId}`);
  };

  return (
    <div className="hero-card">
      <section data-m="hero" className="">
        <h1 tabIndex={-1}>
          Shariah-screening information for one stock or ETF
        </h1>
        <p className="sr-sub">
          Search a ticker, company or fund name to see what a screening
          methodology checks, which data supports it, and when it was last
          reviewed. It is informational research, not a religious ruling.
        </p>
        <form
          className="qform"
          role="search"
          noValidate
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="lbl" htmlFor="s9-q">
            Search by ticker, name or ISIN
          </label>
          <div className="sbox">
            <Search
              className="ic lead"
              size={20}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="s9-q"
              className="inp qinput "
              type="search"
              placeholder="Try EXMP or Example Corp"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-describedby="s9-h"
              aria-controls={query.trim().length > 0 ? "s9-p" : undefined}
              onFocus={() => track("screening_search_started")}
              onBlur={() =>
                track("screening_search_submitted", {
                  result_count: filteredReports.length,
                  has_results: filteredReports.length > 0,
                  query_length: query.length,
                })
              }
            />
          </div>
          <div className="seg-row">
            <span className="seg-l" id="s9-tl">
              Type
            </span>
            <div className="chips" role="radiogroup" aria-labelledby="s9-tl">
              {SECURITY_TYPES.map((type) => (
                <label key={type.value} className="rchip">
                  <input
                    type="radio"
                    name="s9-type"
                    data-t={type.value}
                    value={type.value}
                    checked={selectedType === type.value}
                    onChange={() => setSelectedType(type.value)}
                  />
                  <span>
                    <Check
                      className="ic"
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    {type.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <p className="hint" id="s9-h">
            <Info
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>
              We only list securities with a published report or a stated
              status. Not finding one here says nothing about whether it meets
              any criteria.
            </span>
          </p>
        </form>
      </section>
      {query.length > 0 &&
        (filteredReports.length > 0 ? (
          <section data-m="panel" className="qpanel" id="s9-pn">
            <p className="q-count" aria-live="polite">
              {filteredReports.length} reports for “{query}”
            </p>
            <div className="q-panel">
              <ul className="q-ul" id="s9-p">
                {filteredReports.map((report) => (
                  <li key={report.sym}>
                    <button
                      type="button"
                      className="qrow"
                      data-act="open-report"
                      data-sym={report.sym}
                      aria-label={report.ariaLabel}
                      onClick={() => handleReportClick(report)}
                    >
                      <span className="qm">
                        <b>
                          {report.name}{" "}
                          <span className="muted">· {report.sym}</span>
                        </b>
                        <small>{report.meta}</small>
                        <small>{report.reviewMeta}</small>
                      </span>
                      <span className="qb">
                        {report.badges.map((badge) => (
                          <span
                            key={badge.label}
                            className={`badge ${badge.variant}`}
                          >
                            <BadgeIcon variant={badge.variant} />
                            {badge.label}
                          </span>
                        ))}
                      </span>
                      <ChevronRight
                        className="ic"
                        size={18}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : (
          <section data-m="panel" className="qpanel" id="s9-pn">
            <p className="vh" role="status">
              No reports found.
            </p>
            <div className="q-panel">
              <div className="q-none">
                <p>
                  <b>No published report for "{query}" yet.</b>
                </p>
                <p className="muted">
                  We publish a small number of fully sourced reports instead of
                  thin pages. Check the spelling or try the ticker, or ask us to
                  prioritize this one.
                </p>
                {/* <Link
                  href="#request-report"
                  className="btn btn-secondary btn-sm"
                  data-act="request-report"
                >
                  Request this report
                </Link> */}
              </div>
            </div>
          </section>
        ))}
    </div>
  );
}
