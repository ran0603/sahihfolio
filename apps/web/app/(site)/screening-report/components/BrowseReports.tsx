"use client";

import { useState } from "react";
import {
  Check,
  ChevronRight,
  CircleCheck,
  Clock,
  Info,
  Minus,
  TriangleAlert,
} from "lucide-react";
import { PublicReport } from "@sahihfolio/shared";
import { getDateString } from "src/lib/date-utils";
import { track } from "src/lib/analytics";
import { redirect } from "next/navigation";

const BROWSE_TYPES = [
  { value: "all", label: "All", count: 10 },
  { value: "stock", label: "Stocks", count: 8 },
  { value: "etf", label: "ETFs", count: 1 },
  { value: "reit", label: "REITs", count: 1 },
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
    case "b-mist":
      return (
        <Clock className="ic" size={14} strokeWidth={1.5} aria-hidden="true" />
      );
  }
}

export function BrowseReports({
  publicReports,
}: {
  publicReports: Array<PublicReport>;
}) {
  const [selectedType, setSelectedType] = useState<string>("all");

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
    selectedType === "all"
      ? publishedReports
      : publishedReports.filter((report) => report.type === selectedType);

  const handleReportClick = (report: (typeof publishedReports)[0]) => {
    track("security_selected_from_browse", {
      symbol: report.sym,
      asset_type: report.type,
      meta: report.meta,
      review_meta: report.reviewMeta,
    });

    redirect(`/screening-report/${report.publicId}`);
  };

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
                onClick={() => handleReportClick(report)}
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
