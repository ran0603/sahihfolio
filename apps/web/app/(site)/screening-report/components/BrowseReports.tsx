"use client";

import { useState } from "react";
import {
  Check,
  ChevronRight,
  CircleCheck,
  Info,
  Minus,
  TriangleAlert,
} from "lucide-react";

const BROWSE_TYPES = [
  { value: "all", label: "All", count: 10 },
  { value: "stock", label: "Stocks", count: 8 },
  { value: "etf", label: "ETFs", count: 1 },
  { value: "reit", label: "REITs", count: 1 },
] as const;

type BadgeVariant = "b-pos" | "b-warn" | "b-neutral" | "b-sand";

interface ReportBadge {
  variant: BadgeVariant;
  label: string;
}

interface PublishedReport {
  sym: string;
  name: string;
  meta: string;
  reviewMeta: string;
  ariaLabel: string;
  type: "stock" | "etf" | "reit";
  badges: ReportBadge[];
}

const PUBLISHED_REPORTS: PublishedReport[] = [
  {
    sym: "EXMP",
    name: "Example Corp",
    meta: "NASDAQ · United States · Stock · US0000000010",
    reviewMeta: "AAOIFI-aligned · FY2025 annual report · Reviewed 1 Oct 2026",
    ariaLabel: "Example Corp (EXMP), Meets selected criteria",
    type: "stock",
    badges: [{ variant: "b-pos", label: "Meets selected criteria" }],
  },
  {
    sym: "DEMO",
    name: "Demo Holdings",
    meta: "LSE · United Kingdom · Stock · GB0000000022",
    reviewMeta: "AAOIFI-aligned · FY2025 annual report · Reviewed 1 Oct 2026",
    ariaLabel: "Demo Holdings (DEMO), Does not meet selected criteria",
    type: "stock",
    badges: [{ variant: "b-warn", label: "Does not meet selected criteria" }],
  },
  {
    sym: "TEST",
    name: "Test Logistics",
    meta: "SGX · Singapore · Stock · SG0000000033",
    reviewMeta:
      "AAOIFI-aligned · Data period unavailable · Reviewed 1 Oct 2026",
    ariaLabel: "Test Logistics (TEST), Insufficient verified data",
    type: "stock",
    badges: [{ variant: "b-neutral", label: "Insufficient verified data" }],
  },
  {
    sym: "SAMP",
    name: "Sample Motors",
    meta: "NYSE · United States · Stock · US0000000044",
    reviewMeta:
      "Result differs by methodology · FY2025 annual report · Reviewed 1 Oct 2026",
    ariaLabel: "Sample Motors (SAMP), Varies by methodology",
    type: "stock",
    badges: [{ variant: "b-sand", label: "Varies by methodology" }],
  },
  {
    sym: "ETFX",
    name: "Sample Global Equity ETF",
    meta: "NYSE Arca · United States · ETF · US0000000052",
    reviewMeta:
      "AAOIFI-aligned · Holdings as of 30 Sep 2026 · Reviewed 1 Oct 2026",
    ariaLabel: "Sample Global Equity ETF (ETFX), Meets selected criteria",
    type: "etf",
    badges: [{ variant: "b-pos", label: "Meets selected criteria" }],
  },
  {
    sym: "EXTL",
    name: "Example Telco",
    meta: "IDX · Indonesia · Stock · ID0000000066",
    reviewMeta: "AAOIFI-aligned · FY2025 annual report · Reviewed 28 Jun 2026",
    ariaLabel: "Example Telco (EXTL), Meets selected criteria",
    type: "stock",
    badges: [
      { variant: "b-pos", label: "Meets selected criteria" },
      { variant: "b-warn", label: "Needs review" },
    ],
  },
];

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

export function BrowseReports() {
  const [selectedType, setSelectedType] = useState<string>("all");

  const filteredReports =
    selectedType === "all"
      ? PUBLISHED_REPORTS
      : PUBLISHED_REPORTS.filter((report) => report.type === selectedType);

  return (
    <section data-m="browse" className="browse">
      <div className="sec-h">
        <div>
          <h2>Published reports</h2>
          <p className="sec-sub">
            Ten sample securities illustrating every status, asset type and
            review state.
          </p>
        </div>
      </div>
      <div className="chips" role="radiogroup" aria-label="Filter by type">
        {BROWSE_TYPES.map((type) => (
          <label key={type.value} className="rchip">
            <input
              type="radio"
              name="s9-bt"
              data-bt={type.value}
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
              {type.label} <small>{type.count}</small>
            </span>
          </label>
        ))}
      </div>
      <div className="q-panel">
        <ul className="q-ul">
          {filteredReports.map((report) => (
            <li key={report.sym}>
              <button
                type="button"
                className="qrow"
                data-act="open-report"
                data-sym={report.sym}
                aria-label={report.ariaLabel}
              >
                <span className="qm">
                  <b>
                    {report.name} <span className="muted">· {report.sym}</span>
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
        <div className="q-more">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            data-act="browse-all"
          >
            Show all 10 reports
          </button>
        </div>
      </div>
    </section>
  );
}
