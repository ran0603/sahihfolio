"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  History,
  Save,
} from "lucide-react";
import {
  saveReportBusinessActivity,
  saveReportPeriod,
} from "src/lib/reports/actions";

export interface EditReportData {
  id: string;
  publicId: string;
  version: number;
  status: string;
  result: string;
  summaryExplanation: string;
  dataPeriodLabel: string;
  businessActivitySummary: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  securitySymbol: string;
  securityName: string;
  securityExchange: string;
  securityAssetType: string;
  methodologyName: string;
  sources: { label: string; url?: string; type?: string }[];
  limitations: string[];
}

export interface ReportVersionItem {
  id: string;
  version: number;
  status: string;
  result: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
}

export default function ReportEditContent({
  report,
  versions,
}: {
  report: EditReportData;
  versions: ReportVersionItem[];
}) {
  const [tab, setTab] = useState<"overview" | "edit" | "versions">("overview");
  const [periodLabel, setPeriodLabel] = useState(report.dataPeriodLabel);
  const [bizSummary, setBizSummary] = useState(report.businessActivitySummary);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const isDraft = report.status === "draft";

  const handleSaveDraft = async () => {
    setSaving(true);
    setSaveMsg(null);
    setSaveErr(null);
    try {
      await saveReportPeriod(report.id, { label: periodLabel });
      await saveReportBusinessActivity(report.id, {
        summary: bizSummary,
        nonPermissibleActivities: [],
      });
      setSaveMsg("Draft changes saved.");
    } catch (err) {
      setSaveErr(
        err instanceof Error ? err.message : "Failed to save changes.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/admin">Dashboard</Link>
        <span aria-hidden="true">/</span>
        <Link href="/admin/screening-reports">Screening reports</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">
          {report.securitySymbol} v{report.version}
        </span>
      </nav>

      <div className="ad-head">
        <div>
          <h1 tabIndex={-1}>
            {report.securitySymbol} — {report.securityName}
          </h1>
          <p className="ad-sub">
            {report.securityAssetType.toUpperCase()} · {report.securityExchange}{" "}
            · {report.methodologyName} · <code>{report.publicId}</code>
          </p>
          <p className="sumline">
            <span
              className={`badge ${
                report.status === "published"
                  ? "b-pos"
                  : report.status === "draft"
                    ? "b-neutral"
                    : "b-mist"
              }`}
            >
              {report.status}
            </span>{" "}
            · Version {report.version}
            {report.reviewedAt
              ? ` · Reviewed ${report.reviewedAt} by ${report.reviewedBy ?? "Admin"}`
              : " · Not yet reviewed"}
          </p>
        </div>
        <div className="ad-act">
          <Link
            href={`/admin/screening-reports/${report.id}/preview`}
            className="btn btn-secondary btn-sm"
          >
            <Eye size={18} /> Preview
          </Link>
          {isDraft && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={saving}
              onClick={handleSaveDraft}
            >
              <Save size={18} /> {saving ? "Saving…" : "Save draft"}
            </button>
          )}
        </div>
      </div>

      {saveMsg && (
        <div
          className="alert a-success flat"
          role="status"
          style={{ marginBottom: 16 }}
        >
          <CheckCircle2 size={18} className="a-ic" />
          <div className="a-body">
            <strong>Saved</strong>
            <p>{saveMsg}</p>
          </div>
        </div>
      )}

      {saveErr && (
        <div
          className="alert a-error flat"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          <AlertTriangle size={18} className="a-ic" />
          <div className="a-body">
            <strong>Save failed</strong>
            <p>{saveErr}</p>
          </div>
        </div>
      )}

      <div className="ad-card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === "overview" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("overview")}
          >
            <FileText size={16} /> Overview
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === "edit" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("edit")}
          >
            <Clock size={16} /> Edit inputs
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === "versions" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("versions")}
          >
            <History size={16} /> Versions ({versions.length})
          </button>
        </div>
      </div>

      {tab === "overview" && (
        <div className="ad-card" style={{ display: "grid", gap: 16 }}>
          <div>
            <h2 className="ad-h2" style={{ marginTop: 0 }}>
              Summary explanation
            </h2>
            <p>{report.summaryExplanation || "No summary explanation yet."}</p>
          </div>
          <div>
            <h3 className="ad-h3">Data period</h3>
            <p className="muted">{report.dataPeriodLabel || "Not specified"}</p>
          </div>
          <div>
            <h3 className="ad-h3">Business activity</h3>
            <p>
              {report.businessActivitySummary ||
                "No business activity summary yet."}
            </p>
          </div>
          <div>
            <h3 className="ad-h3">Sources ({report.sources.length})</h3>
            {report.sources.length === 0 ? (
              <p className="muted">No sources attached.</p>
            ) : (
              <ul>
                {report.sources.map((s, idx) => (
                  <li key={idx}>
                    {s.label}{" "}
                    {s.url && (
                      <a href={s.url} target="_blank" rel="noreferrer">
                        ({s.url})
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === "edit" && (
        <div className="ad-card" style={{ display: "grid", gap: 16 }}>
          {!isDraft && (
            <div className="alert a-warning flat">
              <AlertTriangle size={18} className="a-ic" />
              <div className="a-body">
                <strong>Read-only</strong>
                <p>Only draft reports can be edited directly.</p>
              </div>
            </div>
          )}
          <div>
            <label className="lbl" htmlFor="edit-period-label">
              Data period label
            </label>
            <input
              id="edit-period-label"
              className="inp"
              disabled={!isDraft}
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
            />
          </div>
          <div>
            <label className="lbl" htmlFor="edit-biz-summary">
              Business activity summary
            </label>
            <textarea
              id="edit-biz-summary"
              className="ta"
              rows={4}
              disabled={!isDraft}
              value={bizSummary}
              onChange={(e) => setBizSummary(e.target.value)}
            />
          </div>
          {isDraft && (
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={saving}
                onClick={handleSaveDraft}
              >
                <Save size={16} /> {saving ? "Saving…" : "Save draft"}
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "versions" && (
        <div className="ad-card">
          <h2 className="ad-h2" style={{ marginTop: 0 }}>
            Version history
          </h2>
          <ul className="vlist">
            {versions.map((v) => (
              <li key={v.id}>
                <span className="vv">v{v.version}</span>
                <span
                  className={`badge ${
                    v.status === "published"
                      ? "b-pos"
                      : v.status === "draft"
                        ? "b-neutral"
                        : "b-mist"
                  }`}
                >
                  {v.status}
                </span>
                <span className="vd">
                  {v.reviewedAt ?? "Not reviewed"} ·{" "}
                  {v.reviewedBy ?? "Unassigned"}
                </span>
                <span className="va">
                  <Link
                    href={`/admin/screening-reports/${v.id}`}
                    className="link-btn"
                  >
                    Open
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
