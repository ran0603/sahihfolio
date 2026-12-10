"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  Info,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { createReportDraft } from "src/lib/reports/actions";

export interface SecurityOption {
  id: string;
  symbol: string;
  name: string;
  assetType: string;
  exchange: string;
}

export interface MethodologyOption {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

const STEPS = [
  ["Security", "Which stock or ETF"],
  ["Methodology", "Rules to apply"],
  ["Data period", "Reporting period"],
  ["Business activity", "Revenue and activities"],
  ["Financial inputs", "Figures and ratios"],
  ["Result", "Proposed and final"],
  ["Sources", "Evidence for each claim"],
  ["Preview", "The public page"],
  ["Publish", "Sign off"],
] as const;

const THR = { npi: 5, debt: 30, secs: 30 };

export default function ReportNewContent({
  securities,
  methodologies,
}: {
  securities: SecurityOption[];
  methodologies: MethodologyOption[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [stOpen, setStOpen] = useState(false);
  const [secQuery, setSecQuery] = useState("");
  const [securityId, setSecurityId] = useState("");
  const [methodologyId, setMethodologyId] = useState(
    methodologies[0]?.id ?? "",
  );
  const [periodLabel, setPeriodLabel] = useState("FY2025 annual report");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");

  const [bizSummary, setBizSummary] = useState("");
  const [rev, setRev] = useState("");
  const [npr, setNpr] = useState("");
  const [debt, setDebt] = useState("");
  const [secs, setSecs] = useState("");
  const [denv, setDenv] = useState("");
  const [denk, setDenk] = useState<"assets" | "mcap">("assets");

  const [resSummary, setResSummary] = useState("");
  const [sources, setSources] = useState([
    { label: "", url: "", type: "annual_report", date: "" },
  ]);
  const [qa, setQa] = useState([false, false, false]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSec = securities.find((s) => s.id === securityId);
  const selectedMeth = methodologies.find((m) => m.id === methodologyId);

  const filteredSecs = useMemo(() => {
    const q = secQuery.trim().toLowerCase();
    if (!q) return securities.slice(0, 8);
    return securities
      .filter(
        (s) =>
          s.symbol.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [securities, secQuery]);

  const ratios = useMemo(() => {
    const r = parseFloat(rev);
    const n = parseFloat(npr);
    const d = parseFloat(debt);
    const s = parseFloat(secs);
    const den = parseFloat(denv);
    const npPct = r > 0 && !Number.isNaN(n) ? (n / r) * 100 : null;
    const debtPct = den > 0 && !Number.isNaN(d) ? (d / den) * 100 : null;
    const secPct = den > 0 && !Number.isNaN(s) ? (s / den) * 100 : null;
    return [
      {
        label: "Non-permissible income",
        v: npPct,
        thr: THR.npi,
        pass: npPct !== null && npPct <= THR.npi,
        formula: "Non-permissible income ÷ total revenue",
      },
      {
        label: "Interest-bearing debt",
        v: debtPct,
        thr: THR.debt,
        pass: debtPct !== null && debtPct <= THR.debt,
        formula:
          denk === "mcap"
            ? "Interest-bearing debt ÷ market capitalization"
            : "Interest-bearing debt ÷ total assets",
      },
      {
        label: "Interest-bearing securities",
        v: secPct,
        thr: THR.secs,
        pass: secPct !== null && secPct <= THR.secs,
        formula:
          denk === "mcap"
            ? "Interest-bearing securities ÷ market capitalization"
            : "Interest-bearing securities ÷ total assets",
      },
    ];
  }, [rev, npr, debt, secs, denv, denk]);

  const handleCreateDraft = async () => {
    if (!securityId || !methodologyId) {
      setError("Please select both a security and a methodology.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const row = await createReportDraft({ securityId, methodologyId });
      router.push(`/admin/screening-reports/${row.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create draft.");
      setSubmitting(false);
    }
  };

  const subtitle = selectedSec
    ? `${selectedSec.symbol} · ${selectedSec.name}${selectedMeth ? ` · ${selectedMeth.name}` : ""}`
    : "Choose a security to start a draft. Nothing is public until you publish.";

  return (
    <div>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/admin/screening-reports">Screening reports</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">New report</span>
      </nav>

      <div className="ad-head">
        <div>
          <h1 tabIndex={-1}>New screening report</h1>
          <p className="ad-sub">{subtitle}</p>
        </div>
        <div className="ad-act">
          <Link
            href="/admin/screening-reports"
            className="btn btn-ghost btn-sm"
          >
            Cancel
          </Link>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={submitting || !securityId || !methodologyId}
            onClick={handleCreateDraft}
          >
            <Save size={16} />
            {submitting ? "Creating…" : "Create draft"}
          </button>
        </div>
      </div>

      {error && (
        <div
          className="alert a-error flat"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          <AlertTriangle size={20} className="a-ic" />
          <div className="a-body">
            <strong>Could not create report</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      <div className="wz-compact">
        <button
          type="button"
          className="stp-cur"
          aria-expanded={stOpen}
          onClick={() => setStOpen((v) => !v)}
        >
          <span>
            <small>
              Step {step} of {STEPS.length}
            </small>
            <b>{STEPS[step - 1][0]}</b>
          </span>
          <ChevronDown size={18} />
        </button>
        <div className="prog" aria-hidden="true">
          <i style={{ width: `${Math.round((step / STEPS.length) * 100)}%` }} />
        </div>
      </div>

      <div className="wz-grid">
        <section className="wz-side">
          <nav
            aria-label="Report steps"
            className={`wz-nav ${stOpen ? "open" : ""}`}
          >
            <ol className="wz-steps">
              {STEPS.map(([title, desc], idx) => {
                const n = idx + 1;
                const cur = n === step;
                const done = n < step;
                const st = cur ? "cur" : done ? "done" : "todo";
                return (
                  <li key={title}>
                    <button
                      type="button"
                      className={`stp ${st}`}
                      aria-current={cur ? "step" : undefined}
                      onClick={() => {
                        setStep(n);
                        setStOpen(false);
                      }}
                    >
                      <span className="stp-n" aria-hidden="true">
                        {done ? <Check size={16} /> : n}
                      </span>
                      <span className="stp-t">
                        <b>{title}</b>
                        <small>{desc}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </section>

        <div className="wz-main">
          <div className="ad-card wz-card">
            <div className="wz-h">
              <span className="wz-k">
                Step {step} of {STEPS.length}
              </span>
              <h2 tabIndex={-1}>{STEPS[step - 1][0]}</h2>
            </div>

            {step === 1 && (
              <div>
                <p className="ad-sub">
                  Pick the security this report is about. Each security has one
                  report per methodology.
                </p>
                <div className="fld">
                  <label className="lbl" htmlFor="sec-search">
                    Search by ticker or name
                  </label>
                  <div className="sbox">
                    <Search size={20} className="lead" />
                    <input
                      id="sec-search"
                      type="search"
                      className="inp"
                      placeholder="Try AAPL or Microsoft"
                      value={secQuery}
                      onChange={(e) => setSecQuery(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                </div>
                <ul className="plist" role="radiogroup" aria-label="Securities">
                  {filteredSecs.map((s) => {
                    const sel = securityId === s.id;
                    return (
                      <li key={s.id} className={`pr ${sel ? "sel" : ""}`}>
                        <button
                          type="button"
                          className="pr-b"
                          role="radio"
                          aria-checked={sel}
                          onClick={() => setSecurityId(s.id)}
                        >
                          <span className="pr-r" aria-hidden="true" />
                          <span className="pr-t">
                            <b>
                              {s.symbol} <span className="pr-n">{s.name}</span>
                            </b>
                            <small>
                              {s.assetType.toUpperCase()} · {s.exchange}
                            </small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {filteredSecs.length === 0 && (
                    <li className="empty-s">
                      <b>No security matches “{secQuery}”</b>
                      <span>Check the ticker or company name.</span>
                    </li>
                  )}
                </ul>
              </div>
            )}

            {step === 2 && (
              <div>
                <p className="ad-sub">
                  The methodology sets the ratios and thresholds.
                </p>
                <div
                  role="radiogroup"
                  aria-label="Methodology"
                  className="mcards"
                >
                  {methodologies.map((m) => {
                    const sel = methodologyId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`mc ${sel ? "sel" : ""}`}
                        role="radio"
                        aria-checked={sel}
                        onClick={() => setMethodologyId(m.id)}
                      >
                        <span className="pr-r" aria-hidden="true" />
                        <span className="mc-b">
                          <b>{m.name}</b>
                          {m.description && <small>{m.description}</small>}
                          <span className="mt">
                            <span>
                              <b>{THR.npi}%</b> or less
                            </span>
                            <span>Non-permissible income ÷ total revenue</span>
                            <span>
                              <b>{THR.debt}%</b> or less
                            </span>
                            <span>Interest-bearing debt ÷ total assets</span>
                            <span>
                              <b>{THR.secs}%</b> or less
                            </span>
                            <span>
                              Interest-bearing securities ÷ total assets
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="alert a-info flat">
                  <Info size={18} className="a-ic" />
                  <div className="a-body">
                    <strong>Thresholds come from the methodology record</strong>
                    <p>
                      Results can differ between methodologies, and reports will
                      say so.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: "grid", gap: 14, maxWidth: 520 }}>
                <div className="fld">
                  <label className="lbl" htmlFor="period-label">
                    Period label
                  </label>
                  <input
                    id="period-label"
                    className="inp"
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    placeholder="e.g. FY2025 annual report"
                  />
                </div>
                <div className="g2">
                  <div className="fld">
                    <label className="lbl" htmlFor="period-start">
                      Start date
                    </label>
                    <input
                      id="period-start"
                      type="date"
                      className="inp"
                      value={periodStart}
                      onChange={(e) => setPeriodStart(e.target.value)}
                    />
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="period-end">
                      End date
                    </label>
                    <input
                      id="period-end"
                      type="date"
                      className="inp"
                      value={periodEnd}
                      onChange={(e) => setPeriodEnd(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="fld">
                <label className="lbl" htmlFor="biz-summary">
                  Activity summary
                </label>
                <textarea
                  id="biz-summary"
                  className="ta"
                  rows={4}
                  value={bizSummary}
                  onChange={(e) => setBizSummary(e.target.value)}
                  placeholder="Describe core revenue streams and any non-permissible activities..."
                />
              </div>
            )}

            {step === 5 && (
              <div style={{ display: "grid", gap: 16 }}>
                <div className="g2">
                  <div className="fld">
                    <label className="lbl" htmlFor="fin-rev">
                      Total revenue
                    </label>
                    <input
                      id="fin-rev"
                      className="inp"
                      type="number"
                      value={rev}
                      onChange={(e) => setRev(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="fin-npr">
                      Non-permissible revenue
                    </label>
                    <input
                      id="fin-npr"
                      className="inp"
                      type="number"
                      value={npr}
                      onChange={(e) => setNpr(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="fin-debt">
                      Interest-bearing debt
                    </label>
                    <input
                      id="fin-debt"
                      className="inp"
                      type="number"
                      value={debt}
                      onChange={(e) => setDebt(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="fin-secs">
                      Interest-bearing securities
                    </label>
                    <input
                      id="fin-secs"
                      className="inp"
                      type="number"
                      value={secs}
                      onChange={(e) => setSecs(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="fin-denk">
                      Denominator basis
                    </label>
                    <select
                      id="fin-denk"
                      className="sel"
                      value={denk}
                      onChange={(e) =>
                        setDenk(e.target.value as "assets" | "mcap")
                      }
                    >
                      <option value="assets">Total assets</option>
                      <option value="mcap">Market capitalisation</option>
                    </select>
                  </div>
                  <div className="fld">
                    <label className="lbl" htmlFor="fin-denv">
                      Denominator value
                    </label>
                    <input
                      id="fin-denv"
                      className="inp"
                      type="number"
                      value={denv}
                      onChange={(e) => setDenv(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <section className="live" aria-label="Live calculation">
                  <div className="live-h">
                    <h3>Live calculation</h3>
                  </div>
                  <ul className="lvl">
                    {ratios.map((r) => {
                      const w =
                        r.v === null
                          ? 0
                          : Math.min(100, (r.v / (r.thr * 2)) * 100);
                      return (
                        <li key={r.label} className="lv">
                          <div className="lv-t">
                            <b>{r.label}</b>
                            {r.v === null ? (
                              <span className="badge b-neutral">
                                Needs input
                              </span>
                            ) : r.pass ? (
                              <span className="badge b-pos">
                                <CheckCircle2 size={14} /> Within limit
                              </span>
                            ) : (
                              <span className="badge b-warn">
                                <AlertTriangle size={14} /> Over limit
                              </span>
                            )}
                          </div>
                          <div className="lv-v">
                            <span className="lv-n">
                              {r.v === null ? "—" : `${r.v.toFixed(1)}%`}
                            </span>
                            <span className="lv-l">limit {r.thr}%</span>
                          </div>
                          <div className="lv-b" aria-hidden="true">
                            <i
                              className={
                                r.v === null ? "" : r.pass ? "ok" : "over"
                              }
                              style={{ width: `${w}%` }}
                            />
                            <u style={{ left: "50%" }} />
                          </div>
                          <p className="lv-f">{r.formula}</p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            )}

            {step === 6 && (
              <div className="fld">
                <label className="lbl" htmlFor="res-summary">
                  Summary explanation
                </label>
                <textarea
                  id="res-summary"
                  className="ta"
                  rows={4}
                  value={resSummary}
                  onChange={(e) => setResSummary(e.target.value)}
                  placeholder="Plain-language summary of the screening outcome..."
                />
              </div>
            )}

            {step === 7 && (
              <div style={{ display: "grid", gap: 14 }}>
                {sources.map((src, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr auto",
                      gap: 10,
                      alignItems: "end",
                    }}
                  >
                    <div className="fld" style={{ marginBottom: 0 }}>
                      <label className="lbl">Source label</label>
                      <input
                        className="inp"
                        value={src.label}
                        onChange={(e) =>
                          setSources((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, label: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="e.g. FY2025 10-K"
                      />
                    </div>
                    <div className="fld" style={{ marginBottom: 0 }}>
                      <label className="lbl">URL</label>
                      <input
                        className="inp"
                        value={src.url}
                        onChange={(e) =>
                          setSources((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, url: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="https://..."
                      />
                    </div>
                    <button
                      type="button"
                      className="icon-btn sm"
                      aria-label="Remove source"
                      onClick={() =>
                        setSources((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setSources((prev) => [
                        ...prev,
                        { label: "", url: "", type: "annual_report", date: "" },
                      ])
                    }
                  >
                    <Plus size={16} /> Add source
                  </button>
                </div>
              </div>
            )}

            {step === 8 && (
              <div style={{ display: "grid", gap: 12 }}>
                <p className="muted">
                  <Eye size={16} className="ic" /> Security:{" "}
                  <strong>
                    {selectedSec
                      ? `${selectedSec.symbol} — ${selectedSec.name}`
                      : "Not selected"}
                  </strong>{" "}
                  · Methodology:{" "}
                  <strong>{selectedMeth?.name ?? "Not selected"}</strong> ·
                  Period: <strong>{periodLabel || "—"}</strong>
                </p>
                <p>{resSummary || "No summary explanation entered yet."}</p>
              </div>
            )}

            {step === 9 && (
              <div style={{ display: "grid", gap: 12 }}>
                <label className="chk">
                  <input
                    type="checkbox"
                    checked={qa[0]}
                    onChange={(e) => setQa([e.target.checked, qa[1], qa[2]])}
                  />
                  <span>
                    I have verified the security and methodology selection.
                  </span>
                </label>
                <label className="chk">
                  <input
                    type="checkbox"
                    checked={qa[1]}
                    onChange={(e) => setQa([qa[0], e.target.checked, qa[2]])}
                  />
                  <span>
                    Financial inputs and sources are ready for review.
                  </span>
                </label>
              </div>
            )}

            <div className="wz-foot">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={step <= 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ArrowLeft size={18} /> Back
              </button>
              <span className="grow" />
              {step < STEPS.length ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                >
                  Next: {STEPS[step][0]} <ArrowRight size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting || !securityId || !methodologyId}
                  onClick={handleCreateDraft}
                >
                  <Send size={18} />
                  {submitting ? "Creating draft…" : "Create draft report"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
