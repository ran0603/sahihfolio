"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Filter,
  History,
  Info,
  Link2,
  Minus,
  MoreHorizontal,
  Plus,
  Search,
  X,
} from "lucide-react";

type ReportStatus = "pub" | "review" | "draft" | "arc";
type ReportResult = "ok" | "no" | "var" | "na" | "rev" | "arc";
type SecurityType = "Stock" | "ETF" | "REIT" | "Sukuk";
type SortKey = "attn" | "old" | "new" | "az" | "za";

export interface ScreeningReport {
  id: string;
  sym: string;
  name: string;
  type: SecurityType;
  ex: string;
  st: ReportStatus;
  res: ReportResult;
  date: string;
  days: number | null;
  by: string;
  v: number;
  dv?: number;
  pid: string;
  issues: string[];
}

const TODAY = "20 Oct 2026";
const REVS = ["Razan", "Omar", "Layla"];
const REASONS = [
  "Delisted or merged",
  "No longer maintained",
  "Replaced by another report",
  "Other",
];

const STF: [string, string][] = [
  ["all", "All statuses"],
  ["pub", "Published"],
  ["stale", "Needs review"],
  ["review", "In review"],
  ["draft", "Draft"],
  ["arc", "Archived"],
];

const RSF: [string, string][] = [
  ["all", "All results"],
  ["ok", "Meets selected criteria"],
  ["no", "Does not meet selected criteria"],
  ["var", "Varies by methodology"],
  ["na", "Insufficient verified data"],
  ["rev", "Under review"],
  ["arc", "Archived"],
];

const TYF: [string, string][] = [
  ["all", "All types"],
  ["Stock", "Stock"],
  ["ETF", "ETF"],
  ["REIT", "REIT"],
  ["Sukuk", "Sukuk"],
];

const SORTS: [SortKey, string][] = [
  ["attn", "Needs attention first"],
  ["old", "Oldest review first"],
  ["new", "Newest review first"],
  ["az", "Name, A to Z"],
  ["za", "Name, Z to A"],
];

export type { ReportStatus, ReportResult, SecurityType };

const isStale = (r: ScreeningReport) => r.st === "pub" && (r.days ?? 0) > 90;
const plural = (n: number, a: string, b: string) => (n === 1 ? a : b);
const labelOf = (arr: [string, string][], k: string) =>
  (arr.find(([v]) => v === k) || [k, k])[1];

function parseDate(s: string) {
  return new Date(s + " 12:00");
}

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function versionsOf(r: ScreeningReport) {
  const out: {
    v: number;
    kind: "draft" | "current" | "old";
    date: string;
    by: string;
    note: string;
  }[] = [];
  const draft = r.st === "review" || r.st === "draft";
  const dv = draft ? r.v : r.dv || 0;
  const top = draft ? r.v - 1 : r.v;
  const base = r.date ? parseDate(r.date) : parseDate("1 Oct 2026");

  if (dv) {
    out.push({
      v: dv,
      kind: "draft",
      date: "Not published",
      by: draft ? r.by : "Razan",
      note: r.st === "review" ? "Waiting for sign-off" : "In progress",
    });
  }
  for (let i = top; i >= 1; i--) {
    const d = new Date(base.getTime() - (top - i) * 70 * 86400000);
    out.push({
      v: i,
      kind: i === top ? "current" : "old",
      date: i === top ? r.date || fmtDate(d) : fmtDate(d),
      by: REVS[(i + r.sym.length) % 3] ?? "Razan",
      note: i === 1 ? "First published" : "Updated inputs and sources",
    });
  }
  return out;
}

function StatusBadge({ st }: { st: ReportStatus }) {
  switch (st) {
    case "pub":
      return <span className="badge b-pos">Published</span>;
    case "draft":
      return <span className="badge b-neutral">Draft</span>;
    case "review":
      return <span className="badge b-info">In review</span>;
    case "arc":
      return <span className="badge b-mist">Archived</span>;
  }
}

function ResultBadge({ res }: { res: ReportResult }) {
  switch (res) {
    case "ok":
      return (
        <span className="badge b-pos">
          <CheckCircle2 size={14} className="ic" />
          Meets selected criteria
        </span>
      );
    case "no":
      return (
        <span className="badge b-warn">
          <AlertTriangle size={14} className="ic" />
          Does not meet selected criteria
        </span>
      );
    case "var":
      return (
        <span className="badge b-sand">
          <Info size={14} className="ic" />
          Varies by methodology
        </span>
      );
    case "na":
      return (
        <span className="badge b-neutral">
          <Minus size={14} className="ic" />
          Insufficient verified data
        </span>
      );
    case "rev":
      return (
        <span className="badge b-mist">
          <Clock size={14} className="ic" />
          Under review
        </span>
      );
    case "arc":
      return (
        <span className="badge b-mist">
          <Minus size={14} className="ic" />
          Archived
        </span>
      );
  }
}

function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

export default function ScreeningReportsClient({
  initialReports,
}: {
  initialReports: ScreeningReport[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<ScreeningReport[]>(initialReports);
  const [fs, setFs] = useState("all");
  const [fr, setFr] = useState("all");
  const [ft, setFt] = useState("all");
  const [fv, setFv] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("attn");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [sel, setSel] = useState<string[]>([]);
  const [fo, setFo] = useState(false);
  const [tray, setTray] = useState<string | null>(null);
  const [vopen, setVopen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{
    id: string;
    type: "archive" | "review";
  } | null>(null);
  const [bconfirm, setBconfirm] = useState(false);
  const [cfReason, setCfReason] = useState("");
  const [cfCheck, setCfCheck] = useState(false);
  const [cfErr, setCfErr] = useState(false);
  const [toast, setToast] = useState<{ title: string; body?: string } | null>(
    null,
  );

  const showToast = (title: string, body?: string) => {
    setToast({ title, body });
    setTimeout(() => setToast(null), 4000);
  };

  const counts = useMemo(() => {
    const c = {
      all: rows.length,
      pub: 0,
      stale: 0,
      review: 0,
      draft: 0,
      arc: 0,
    };
    rows.forEach((r) => {
      c[r.st]++;
      if (isStale(r)) c.stale++;
    });
    return c;
  }, [rows]);

  const activeFilterCount = [fs, fr, ft, fv].filter((v) => v !== "all").length;

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (fs === "all" || (fs === "stale" ? isStale(r) : r.st === fs)) &&
        (fr === "all" || r.res === fr) &&
        (ft === "all" || r.type === ft) &&
        (fv === "all" || r.by === fv) &&
        (!query ||
          (r.sym + " " + r.name + " " + r.pid).toLowerCase().includes(query)),
    );

    const score = (r: ScreeningReport) =>
      isStale(r)
        ? 0
        : r.issues.length
          ? 1
          : r.st === "review"
            ? 2
            : r.st === "draft"
              ? 3
              : r.st === "pub"
                ? 4
                : 5;
    const d = (r: ScreeningReport) => (r.days == null ? 9999 : r.days);

    if (sort === "attn")
      list.sort((a, b) => score(a) - score(b) || d(b) - d(a));
    else if (sort === "old") list.sort((a, b) => d(b) - d(a));
    else if (sort === "new") list.sort((a, b) => d(a) - d(b));
    else if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => b.name.localeCompare(a.name));

    return list;
  }, [rows, fs, fr, ft, fv, q, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const currentPage = Math.min(page, pages);
  const from = filtered.length ? (currentPage - 1) * size : 0;
  const pageItems = filtered.slice(from, from + size);
  const qNorm = q.trim().toLowerCase();
  const isFiltered = activeFilterCount > 0 || qNorm.length > 0;

  const pageIds = pageItems.map((r) => r.id);
  const selectedOnPage = pageIds.filter((id) => sel.includes(id)).length;
  const allOnPageSelected =
    pageIds.length > 0 && selectedOnPage === pageIds.length;

  const chips: { key: "fs" | "fr" | "ft" | "fv"; label: string }[] = [];
  if (fs !== "all")
    chips.push({ key: "fs", label: "Status: " + labelOf(STF, fs) });
  if (fr !== "all")
    chips.push({ key: "fr", label: "Result: " + labelOf(RSF, fr) });
  if (ft !== "all") chips.push({ key: "ft", label: "Type: " + ft });
  if (fv !== "all") chips.push({ key: "fv", label: "Reviewer: " + fv });

  const clearFilters = () => {
    setFs("all");
    setFr("all");
    setFt("all");
    setFv("all");
    setPage(1);
  };

  const clearAll = () => {
    clearFilters();
    setQ("");
  };

  const toggleSelectAllPage = () => {
    if (allOnPageSelected) {
      setSel((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSel((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSel((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const exportCsv = (items: ScreeningReport[]) => {
    const header = [
      "Symbol",
      "Name",
      "Type",
      "Exchange",
      "Status",
      "Result",
      "Version",
      "Last Reviewed",
      "Reviewer",
      "Public ID",
    ];
    const lines = [
      header.join(","),
      ...items.map((r) =>
        [
          r.sym,
          `"${r.name.replace(/"/g, '""')}"`,
          r.type,
          r.ex,
          r.st,
          r.res,
          `v${r.v}`,
          r.date || "Never",
          r.by,
          r.pid,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "screening-reports.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      "Exported CSV",
      `${items.length} ${plural(items.length, "report", "reports")} downloaded.`,
    );
  };

  const handleArchiveRow = (id: string) => {
    if (!cfReason) {
      setCfErr(true);
      return;
    }
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, st: "arc", res: "arc" } : r)),
    );
    setConfirm(null);
    setTray(null);
    setCfReason("");
    setCfErr(false);
    showToast(
      "Report archived",
      "The report stays public with the Archived label.",
    );
  };

  const handleReviewRow = (id: string) => {
    if (!cfCheck) {
      setCfErr(true);
      return;
    }
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, date: TODAY, days: 0, by: "Razan" } : r,
      ),
    );
    setConfirm(null);
    setTray(null);
    setCfCheck(false);
    setCfErr(false);
    showToast("Marked as reviewed", `Recorded ${TODAY} by Razan.`);
  };

  const handleBulkArchive = () => {
    if (!cfReason) {
      setCfErr(true);
      return;
    }
    const eligCount = rows.filter(
      (r) => sel.includes(r.id) && r.st === "pub",
    ).length;
    setRows((prev) =>
      prev.map((r) =>
        sel.includes(r.id) && r.st === "pub"
          ? { ...r, st: "arc", res: "arc" }
          : r,
      ),
    );
    setSel([]);
    setBconfirm(false);
    setCfReason("");
    setCfErr(false);
    showToast(
      `Archived ${eligCount} ${plural(eligCount, "report", "reports")}`,
      "They remain public with the Archived label.",
    );
  };

  const handleDuplicate = (r: ScreeningReport) => {
    setRows((prev) =>
      prev.map((item) =>
        item.id === r.id ? { ...item, dv: item.v + 1 } : item,
      ),
    );
    showToast(
      `Draft v${r.v + 1} created`,
      `Duplicated ${r.sym} as a new draft version.`,
    );
  };

  const eligibleBulkCount = rows.filter(
    (r) => sel.includes(r.id) && r.st === "pub",
  ).length;
  const skippedBulkCount = sel.length - eligibleBulkCount;

  return (
    <div>
      {toast && (
        <div className="toasts" aria-live="polite">
          <div className="toast t-success" role="status">
            <CheckCircle2 size={20} className="t-ic" />
            <div className="t-body">
              <strong>{toast.title}</strong>
              {toast.body && <span>{toast.body}</span>}
            </div>
            <button
              type="button"
              className="icon-btn sm"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/admin">Dashboard</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Screening reports</span>
      </nav>

      <div className="ad-head">
        <div>
          <h1 tabIndex={-1}>Screening reports</h1>
          <p className="ad-sub">
            Every report and its versions. Open one to edit, review or publish
            it.
          </p>
          <p className="sumline">
            {counts.all ? (
              <>
                {counts.all} reports · {counts.pub} published · {counts.review}{" "}
                in review · {counts.draft}{" "}
                {plural(counts.draft, "draft", "drafts")} · {counts.arc}{" "}
                archived
                {counts.stale > 0 && (
                  <>
                    {" · "}
                    <span className="badge b-warn">
                      <AlertTriangle size={14} className="ic" />
                      {counts.stale} need review
                    </span>
                  </>
                )}
              </>
            ) : (
              "No reports yet"
            )}
          </p>
        </div>
        <div className="ad-act">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!counts.all}
            onClick={() => exportCsv(filtered)}
          >
            <Download size={18} /> Export CSV
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => router.push("/admin/screening-reports/new")}
          >
            <Plus size={18} /> New report
          </button>
        </div>
      </div>

      <div className="ad-card fcard">
        <div className="fbar">
          <div className="sbox qsearch">
            <Search size={20} className="lead" />
            <input
              id="screening-q"
              className="inp qq"
              type="search"
              placeholder="Search reports"
              aria-label="Search reports by ticker, name or public ID"
              autoComplete="off"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            {q && (
              <button
                type="button"
                className="icon-btn sm clr"
                aria-label="Clear search"
                onClick={() => {
                  setQ("");
                  setPage(1);
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm ftoggle"
            aria-expanded={fo}
            aria-controls="screening-fp"
            onClick={() => setFo((v) => !v)}
          >
            <Filter size={18} /> Filters
            {activeFilterCount > 0 && (
              <span className="qc">{activeFilterCount}</span>
            )}
          </button>
        </div>

        <div className={`fpanel ${fo ? "open" : ""}`} id="screening-fp">
          <div className="ff">
            <label className="lbl" htmlFor="screening-fs">
              Status
            </label>
            <select
              id="screening-fs"
              className="sel fsel"
              value={fs}
              onChange={(e) => {
                setFs(e.target.value);
                setPage(1);
              }}
            >
              {STF.map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="ff">
            <label className="lbl" htmlFor="screening-fr">
              Public result
            </label>
            <select
              id="screening-fr"
              className="sel fsel"
              value={fr}
              onChange={(e) => {
                setFr(e.target.value);
                setPage(1);
              }}
            >
              {RSF.map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="ff">
            <label className="lbl" htmlFor="screening-ft">
              Type
            </label>
            <select
              id="screening-ft"
              className="sel fsel"
              value={ft}
              onChange={(e) => {
                setFt(e.target.value);
                setPage(1);
              }}
            >
              {TYF.map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="ff">
            <label className="lbl" htmlFor="screening-fv">
              Reviewer
            </label>
            <select
              id="screening-fv"
              className="sel fsel"
              value={fv}
              onChange={(e) => {
                setFv(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">Anyone</option>
              {REVS.map((rev) => (
                <option key={rev} value={rev}>
                  {rev}
                </option>
              ))}
            </select>
          </div>
          <div className="ff">
            <label className="lbl" htmlFor="screening-so">
              Sort by
            </label>
            <select
              id="screening-so"
              className="sel fsel"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              {SORTS.map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {chips.length > 0 && (
          <ul className="achips" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  className="chipx"
                  onClick={() => {
                    if (c.key === "fs") setFs("all");
                    if (c.key === "fr") setFr("all");
                    if (c.key === "ft") setFt("all");
                    if (c.key === "fv") setFv("all");
                    setPage(1);
                  }}
                >
                  {c.label}
                  <span className="vh"> Remove this filter</span>
                  <X size={14} />
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="link-btn" onClick={clearFilters}>
                Clear all filters
              </button>
            </li>
          </ul>
        )}
      </div>

      {sel.length > 0 && (
        <div className="bulk" role="region" aria-label="Bulk actions">
          <div className="bulk-row">
            <span className="bsel">
              <b>{sel.length} selected</b>
              <span>{sel.length > rows.length ? "" : "across all pages"}</span>
            </span>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  exportCsv(rows.filter((r) => sel.includes(r.id)))
                }
              >
                <Download size={18} /> Export selected
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-expanded={bconfirm}
                onClick={() => {
                  setBconfirm((v) => !v);
                  setCfErr(false);
                }}
              >
                <Archive size={18} /> Archive
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSel([]);
                  setBconfirm(false);
                }}
              >
                Clear selection
              </button>
            </div>
          </div>

          {bconfirm && (
            <div
              className="qr-cf bcf"
              role="group"
              aria-label="Confirm bulk archive"
            >
              <p>
                <b>
                  Archive {eligibleBulkCount}{" "}
                  {plural(eligibleBulkCount, "report", "reports")}?
                </b>{" "}
                They stay public with the label “Archived”.
                {skippedBulkCount > 0 &&
                  ` ${skippedBulkCount} can’t be archived (already archived, or not published) and will be skipped.`}
              </p>
              <label className="lbl" htmlFor="bulk-reason">
                Reason
              </label>
              <select
                id="bulk-reason"
                className={`sel cf-reason ${cfErr ? "invalid" : ""}`}
                value={cfReason}
                onChange={(e) => {
                  setCfReason(e.target.value);
                  setCfErr(false);
                }}
              >
                <option value="">Choose a reason</option>
                {REASONS.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
              {cfErr && (
                <p className="fmsg err" role="alert">
                  <AlertTriangle size={16} />
                  Choose a reason.
                </p>
              )}
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!eligibleBulkCount}
                  onClick={handleBulkArchive}
                >
                  Archive {eligibleBulkCount}{" "}
                  {plural(eligibleBulkCount, "report", "reports")}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setBconfirm(false);
                    setCfErr(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="ad-card flush">
        <p className="vh" role="status" aria-live="polite">
          {rows.length
            ? `${filtered.length} ${plural(filtered.length, "report", "reports")} shown`
            : ""}
        </p>

        {!rows.length ? (
          <div className="empty">
            <FileText size={28} />
            <h3>No reports yet</h3>
            <p>Create the first report to start the review workflow.</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => router.push("/admin/screening-reports/new")}
            >
              <Plus size={18} /> New report
            </button>
          </div>
        ) : !filtered.length ? (
          <div className="gl-none" style={{ margin: "16px 24px 24px" }}>
            <p>
              <b>
                No reports match{qNorm ? ` “${q.trim()}”` : ""}
                {activeFilterCount > 0 ? " with these filters" : ""}.
              </b>
            </p>
            <p className="muted" style={{ fontSize: "14px" }}>
              Check the spelling, or clear the filters.
            </p>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={clearAll}
              >
                Clear search and filters
              </button>
            </div>
          </div>
        ) : (
          <>
            <ul className="qlist">
              <li className="qr hd">
                <div className="qr-main">
                  <span className="c-k">
                    <input
                      type="checkbox"
                      className="selall"
                      aria-label="Select all reports on this page"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAllPage}
                    />
                    <span className="sa-l" aria-hidden="true">
                      Select all on this page
                    </span>
                  </span>
                  <span className="c-s">Security</span>
                  <span className="c-t">Status</span>
                  <span className="c-r">Public result</span>
                  <span className="c-v">Version</span>
                  <span className="c-d">Last reviewed</span>
                  <span className="c-a" />
                </div>
              </li>

              {pageItems.map((r) => {
                const stale = isStale(r);
                const isOpen = tray === r.id;
                const cf = confirm && confirm.id === r.id ? confirm : null;
                const isChecked = sel.includes(r.id);
                const isDraft = r.st === "draft" || r.st === "review";
                const hasPublic = !isDraft || r.v > 1;
                const versions = versionsOf(r);

                return (
                  <li
                    key={r.id}
                    className={`qr ${stale ? "stale" : ""} ${r.issues.length ? "blocked" : ""} ${isOpen || cf ? "open" : ""} ${isChecked ? "picked" : ""}`}
                  >
                    <div className="qr-main">
                      <div className="c-k">
                        <input
                          type="checkbox"
                          className="rsel"
                          aria-label={`Select ${r.sym}`}
                          checked={isChecked}
                          onChange={() => toggleSelectRow(r.id)}
                        />
                      </div>

                      <div className="c-s rg-n">
                        <b>
                          <HighlightText text={r.sym} query={qNorm} />
                          <span className="vh">, </span>
                          <span className="qn">
                            <HighlightText text={r.name} query={qNorm} />
                          </span>
                        </b>
                        <span>
                          {r.type} · {r.ex}
                        </span>
                        <code className="pid">
                          <HighlightText text={r.pid} query={qNorm} />
                        </code>
                      </div>

                      <div className="c-t">
                        <StatusBadge st={r.st} />
                        {stale && (
                          <span className="badge b-warn">
                            <AlertTriangle size={14} className="ic" />
                            Needs review
                          </span>
                        )}
                        {r.issues.length > 0 && (
                          <span className="badge b-warn">
                            {r.issues.length}{" "}
                            {plural(r.issues.length, "blocker", "blockers")}
                          </span>
                        )}
                      </div>

                      <div className="c-r">
                        {r.st === "draft" ? (
                          <span className="muted">Not published</span>
                        ) : (
                          <ResultBadge res={r.res} />
                        )}
                      </div>

                      <div className="c-v">
                        v{r.v}
                        {isDraft ? (
                          <small>draft</small>
                        ) : r.dv ? (
                          <small>draft v{r.dv}</small>
                        ) : null}
                      </div>

                      <div className="c-d">
                        {r.date ? (
                          <>
                            <span className={stale ? "old" : ""}>{r.date}</span>
                            <small>
                              {r.days} {plural(r.days ?? 0, "day", "days")} ago
                              · {r.by}
                            </small>
                          </>
                        ) : (
                          <>
                            <span className="muted">Never reviewed</span>
                            <small>Owner: {r.by}</small>
                          </>
                        )}
                      </div>

                      <div className="c-a">
                        <Link
                          href={`/admin/screening-reports/${r.id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          {r.st === "arc" ? "View" : isDraft ? "Edit" : "Open"}
                          <span className="vh"> {r.sym}</span>
                        </Link>
                        <button
                          type="button"
                          className="icon-btn sm"
                          aria-label={`More actions for ${r.sym}`}
                          aria-expanded={isOpen || Boolean(cf)}
                          onClick={() => {
                            setConfirm(null);
                            setTray((prev) => (prev === r.id ? null : r.id));
                            setVopen(null);
                          }}
                        >
                          <MoreHorizontal size={20} />
                        </button>
                      </div>
                    </div>

                    {cf ? (
                      cf.type === "archive" ? (
                        <div
                          className="qr-cf"
                          role="group"
                          aria-label={`Confirm archiving ${r.sym}`}
                        >
                          <p>
                            <b>Archive {r.sym}?</b> The report stays public with
                            the label “Archived”, and links keep working.
                          </p>
                          <label className="lbl" htmlFor={`cf-reason-${r.id}`}>
                            Reason
                          </label>
                          <select
                            id={`cf-reason-${r.id}`}
                            className={`sel cf-reason ${cfErr ? "invalid" : ""}`}
                            value={cfReason}
                            onChange={(e) => {
                              setCfReason(e.target.value);
                              setCfErr(false);
                            }}
                          >
                            <option value="">Choose a reason</option>
                            {REASONS.map((x) => (
                              <option key={x} value={x}>
                                {x}
                              </option>
                            ))}
                          </select>
                          {cfErr && (
                            <p className="fmsg err" role="alert">
                              <AlertTriangle size={16} />
                              Choose a reason.
                            </p>
                          )}
                          <div className="btn-row">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleArchiveRow(r.id)}
                            >
                              Archive report
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setConfirm(null);
                                setCfErr(false);
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="qr-cf"
                          role="group"
                          aria-label={`Confirm review of ${r.sym}`}
                        >
                          <p>
                            <b>Mark {r.sym} as reviewed?</b> This records
                            today’s date and your name. It doesn’t change the
                            report.
                          </p>
                          <label className="chk">
                            <input
                              type="checkbox"
                              className="cf-check"
                              checked={cfCheck}
                              onChange={(e) => {
                                setCfCheck(e.target.checked);
                                setCfErr(false);
                              }}
                            />
                            <span>
                              I’ve checked the sources against the latest data
                              period.
                            </span>
                          </label>
                          {cfErr && (
                            <p className="fmsg err" role="alert">
                              <AlertTriangle size={16} />
                              Confirm you’ve checked the sources.
                            </p>
                          )}
                          <div className="btn-row">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleReviewRow(r.id)}
                            >
                              Mark as reviewed
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setConfirm(null);
                                setCfErr(false);
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )
                    ) : isOpen ? (
                      <div className="qr-tray">
                        {r.issues.length > 0 && (
                          <div className="qr-iss">
                            <b>Fix before publishing</b>
                            <ul>
                              {r.issues.map((iss) => (
                                <li key={iss}>{iss}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div className="btn-row">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-expanded={vopen === r.id}
                            onClick={() =>
                              setVopen((prev) => (prev === r.id ? null : r.id))
                            }
                          >
                            <History size={18} /> Versions
                          </button>
                          <Link
                            href={`/admin/screening-reports/${r.id}/preview`}
                            className="btn btn-ghost btn-sm"
                          >
                            <Eye size={18} /> Preview
                          </Link>
                          {hasPublic && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                navigator.clipboard?.writeText(
                                  `${window.location.origin}/reports/${r.pid}`,
                                );
                                showToast(
                                  "Public link copied",
                                  `/reports/${r.pid}`,
                                );
                              }}
                            >
                              <Link2 size={18} /> Copy public link
                            </button>
                          )}
                          {(r.st === "pub" || r.st === "arc") && !r.dv && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDuplicate(r)}
                            >
                              <Copy size={18} /> Duplicate as new version
                            </button>
                          )}
                          {stale && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setConfirm({ id: r.id, type: "review" });
                                setCfCheck(false);
                                setCfErr(false);
                              }}
                            >
                              <CheckCircle2 size={18} /> Mark as reviewed
                            </button>
                          )}
                          {r.st === "pub" && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setConfirm({ id: r.id, type: "archive" });
                                setCfReason("");
                                setCfErr(false);
                              }}
                            >
                              <Archive size={18} /> Archive
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setTray(null)}
                          >
                            Close
                          </button>
                        </div>

                        {vopen === r.id && (
                          <div className="vwrap">
                            <h4 className="ad-h3" style={{ marginTop: 0 }}>
                              Versions of {r.sym}
                            </h4>
                            <ul className="vlist">
                              {versions.map((ver, i) => {
                                const nxt = versions[i + 1];
                                return (
                                  <li key={ver.v}>
                                    <span className="vv">v{ver.v}</span>
                                    {ver.kind === "draft" ? (
                                      <span className="badge b-neutral">
                                        Draft
                                      </span>
                                    ) : ver.kind === "current" ? (
                                      <span className="badge b-pos">
                                        Current
                                      </span>
                                    ) : (
                                      <span className="badge b-mist">
                                        Superseded
                                      </span>
                                    )}
                                    <span className="vd">
                                      {ver.date} · {ver.by}
                                    </span>
                                    <span className="vn">{ver.note}</span>
                                    <span className="va">
                                      <Link
                                        href={`/admin/screening-reports/${r.id}?v=${ver.v}`}
                                        className="link-btn"
                                      >
                                        View
                                        <span className="vh">
                                          {" "}
                                          version {ver.v} of {r.sym}
                                        </span>
                                      </Link>
                                      {nxt && (
                                        <button
                                          type="button"
                                          className="link-btn"
                                          onClick={() =>
                                            showToast(
                                              `Comparing v${ver.v} with v${nxt.v}`,
                                              `Version diff for ${r.sym}`,
                                            )
                                          }
                                        >
                                          Compare with v{nxt.v}
                                          <span className="vh">
                                            {" "}
                                            for {r.sym}
                                          </span>
                                        </button>
                                      )}
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                            <p className="hl-n">
                              Earlier versions are kept for audit. The public
                              link always shows the current version.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            <div className="pager">
              <div className="pg-info" role="status" aria-live="polite">
                Showing {from + 1}–{from + pageItems.length} of{" "}
                {filtered.length}
                {isFiltered ? ` (filtered from ${rows.length})` : ""}
              </div>
              <div className="pg-size">
                <label htmlFor="screening-ps">Rows per page</label>
                <select
                  id="screening-ps"
                  className="sel ps"
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={18} /> Previous
                </button>
                <span className="pg-n">
                  Page {currentPage} of {pages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage >= pages}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                >
                  Next <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
