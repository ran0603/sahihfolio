"use client";

import { useMemo, useState } from "react";
import { Link2, Search } from "lucide-react";
import type { ProviderType } from "@sahihfolio/shared";
import type { ReferralRegisterProvider } from "@/lib/providers/get-referral-register-providers";

type RelationshipFilter = "all" | "ref" | "none";

const PROVIDER_TYPE_LABELS: Record<ProviderType, string> = {
  broker: "Broker",
  robo_advisor: "Robo-advisor",
  managed_portfolio: "Managed portfolio",
  etf_provider: "ETF provider",
};

const monthYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const fullDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatMonthYear(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return monthYearFormatter.format(date);
}

function formatUpdatedDate(providers: ReferralRegisterProvider[]): string {
  let latest = 0;
  for (const p of providers) {
    const t = Date.parse(p.updatedAt);
    if (!Number.isNaN(t) && t > latest) latest = t;
  }
  if (!latest) return "1 Oct 2026";
  return fullDateFormatter.format(new Date(latest));
}

function getStatusBadge(status: string): { label: string; className: string } {
  if (status === "published") {
    return { label: "Active", className: "badge b-pos" };
  }
  if (status === "paused") {
    return { label: "Paused", className: "badge b-mist" };
  }
  return { label: "Archived", className: "badge b-mist" };
}

export function ReferralRegister({
  providers,
}: {
  providers: ReferralRegisterProvider[];
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RelationshipFilter>("all");

  const updatedLabel = useMemo(() => formatUpdatedDate(providers), [providers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return providers.filter((p) => {
      if (filter === "ref" && !p.isAffiliated) return false;
      if (filter === "none" && p.isAffiliated) return false;
      if (!q) return true;
      const typeLabel = (PROVIDER_TYPE_LABELS[p.type] ?? p.type).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        typeLabel.includes(q) ||
        p.type.toLowerCase().includes(q)
      );
    });
  }, [providers, query, filter]);

  function handleReport(providerName: string) {
    window.dispatchEvent(
      new CustomEvent("sahihfolio:report-provider", { detail: providerName }),
    );
    document.getElementById("concern")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      data-m="register"
      data-sec="register"
      id="register"
      className="card2"
    >
      <h2>
        Referral register
        <button
          type="button"
          className="anc"
          data-act="copy-sec"
          data-sec="register"
          aria-label="Copy link to the section “Referral register”"
        >
          <Link2 className="ic" width={18} height={18} />
        </button>
      </h2>
      <p>
        Every provider we list, and whether we have a commercial relationship
        with it. Updated {updatedLabel}.
      </p>
      <label className="lbl" htmlFor="m1-g">
        Search providers
      </label>
      <div className="sbox">
        <Search className="ic lead" width={20} height={20} />
        <input
          id="m1-g"
          className="inp gq"
          type="search"
          placeholder="For example, broker"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-controls="m1-gl"
        />
      </div>
      <div
        className="btn-row"
        role="group"
        aria-label="Filter by relationship"
        style={{ marginTop: "12px" }}
      >
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          data-act="rel"
          data-r="all"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          data-act="rel"
          data-r="ref"
          aria-pressed={filter === "ref"}
          onClick={() => setFilter("ref")}
        >
          Referral link
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          data-act="rel"
          data-r="none"
          aria-pressed={filter === "none"}
          onClick={() => setFilter("none")}
        >
          No relationship
        </button>
      </div>
      <p className="gl-c" role="status" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "provider" : "providers"}
      </p>
      <ul className="reg" id="m1-gl">
        <li className="rg-i hd" aria-hidden="true">
          <span className="c-n">Provider</span>
          <span className="c-r">Relationship</span>
          <span className="c-s">Since</span>
          <span className="c-t">Status</span>
          <span className="c-a"></span>
        </li>
        {filtered.length === 0 ? (
          <li className="rg-i" style={{ gridTemplateColumns: "1fr" }}>
            <span className="muted">No providers match your filter.</span>
          </li>
        ) : (
          filtered.map((provider) => {
            const typeLabel =
              PROVIDER_TYPE_LABELS[provider.type] ?? provider.type;
            const statusBadge = getStatusBadge(provider.status);
            return (
              <li className="rg-i" key={provider.id}>
                <div className="c-n rg-n">
                  <b>{provider.name}</b>
                  <span>{typeLabel}</span>
                </div>
                <div className="c-r">
                  {provider.isAffiliated ? (
                    <span className="badge b-sand">
                      <Link2 className="ic" width={14} height={14} />
                      Referral link
                    </span>
                  ) : (
                    <span className="badge b-neutral">
                      No commercial relationship
                    </span>
                  )}
                </div>
                <div className="c-s">
                  {provider.isAffiliated ? (
                    <>
                      <span className="lab">Since </span>
                      {formatMonthYear(provider.since)}
                    </>
                  ) : (
                    <span className="muted">Not applicable</span>
                  )}
                </div>
                <div className="c-t">
                  <span className={statusBadge.className}>
                    {statusBadge.label}
                  </span>
                </div>
                <div className="c-a">
                  <button
                    type="button"
                    className="link-btn"
                    data-act="report-row"
                    data-p={provider.name}
                    onClick={() => handleReport(provider.name)}
                  >
                    Report an issue
                    <span className="vh"> with {provider.name}</span>
                  </button>
                </div>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
