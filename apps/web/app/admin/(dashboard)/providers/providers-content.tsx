"use client";

import {
  Funnel,
  Search,
  TriangleAlert,
  X,
  ChevronRight,
  Plus,
  ChevronLeft,
  Pencil,
  Eye,
  Undo,
  Archive,
  Send,
  Loader2,
  Download,
  Building,
} from "lucide-react";
import { Provider } from "@sahihfolio/database";
import { useState, useTransition, useMemo } from "react";
import { statusOptions } from "../constants";
import { calculateDaysSince, getDateString } from "src/lib/date-utils";
import { toCsvString, triggerDownload } from "src/lib/export-utils";
import Link from "next/link";
import {
  publishProvider,
  unpublishProvider,
  archiveProvider,
  unarchiveProvider,
} from "src/lib/providers/actions";

const TYPE_LABELS: Record<string, string> = {
  broker: "Broker",
  robo_advisor: "Robo-advisor",
  managed_portfolio: "Managed portfolio",
  etf_provider: "ETF provider",
};

const COUNTRY_FILTER_OPTIONS = ["MY", "GB", "US", "CA", "AE", "SA", "SG", "AU"];

const sortOptions: Record<string, string> = {
  name: "Name, A to Z",
  stale: "Stalest review first",
  new: "Recently added",
  countries: "Most countries",
};

const reviewOptions: Record<string, string> = {
  all: "All",
  stale: "Stale (over 90 days)",
  never: "Never reviewed",
  fresh: "Reviewed recently",
};

const typeOptions: Record<string, string> = {
  all: "All",
  broker: "Broker",
  robo_advisor: "Robo-advisor",
  managed_portfolio: "Managed portfolio",
  etf_provider: "ETF provider",
};

const screeningOptions: Record<string, string> = {
  all: "All",
  supported: "Provides screening",
  none: "No screening information",
};

const initialFilters = {
  q: "",
  sort: "name",
  status: "all",
  type: "all",
  country: "all",
  review: "all",
  screening: "all",
};

function getPublishBlockers(provider: Provider): string[] {
  const blockers: string[] = [];
  if (!provider.reviewedAt || !provider.reviewedBy) {
    blockers.push("Record a review date and reviewer.");
  }
  if (!provider.disclosureUrl) {
    blockers.push("Add the provider's disclosure URL.");
  }
  if (!provider.countries || provider.countries.length === 0) {
    blockers.push("Add at least one supported country.");
  }
  if (
    provider.halalScreening?.supported === true &&
    !provider.halalScreening?.sourceUrl &&
    !provider.halalScreening?.source
  ) {
    blockers.push("Cite a source for the Shariah-screening claim.");
  }
  return blockers;
}

export default function ProvidersContent({
  providers: initialProviders,
}: {
  providers: Provider[];
}) {
  const [providers, setProviders] = useState(initialProviders);
  const [filterValues, setFilterValues] = useState(initialFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [openTrayId, setOpenTrayId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    type: "publish" | "draft" | "archive" | "restore";
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{
    type: "success" | "error" | "warning" | "info";
    title: string;
    body?: string;
  } | null>(null);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
  });

  const showToast = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    body?: string,
  ) => {
    setToast({ type, title, body });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const staleProviders = useMemo(
    () =>
      providers.filter(
        (p) =>
          p.status === "published" &&
          p.lastReviewedAt &&
          calculateDaysSince(p.lastReviewedAt) > 90,
      ),
    [providers],
  );

  const resetFilters = () => {
    setFilterValues(initialFilters);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleExport = (format: "csv" | "json") => {
    if (filteredProviders.length === 0) {
      showToast(
        "warning",
        "Nothing to export",
        "No providers match the current filters.",
      );
      return;
    }

    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      triggerDownload(
        JSON.stringify(filteredProviders, null, 2),
        `providers-${dateStamp}.json`,
        "application/json;charset=utf-8",
      );
      showToast(
        "success",
        "Exported JSON",
        `Downloaded ${filteredProviders.length} ${filteredProviders.length === 1 ? "provider" : "providers"}.`,
      );
      return;
    }

    const headers = [
      "id",
      "name",
      "slug",
      "type",
      "status",
      "reviewStatus",
      "countries",
      "markets",
      "assetTypes",
      "halalScreeningSupported",
      "halalScreeningSourceUrl",
      "feesCount",
      "minimumInvestment",
      "disclosureUrl",
      "websiteUrl",
      "isAffiliated",
      "lastReviewedAt",
      "createdAt",
      "updatedAt",
    ];

    const rows = filteredProviders.map((p) => [
      p.id,
      p.name,
      p.slug,
      p.type,
      p.status,
      p.reviewStatus,
      (p.countries ?? []).join("; "),
      (p.markets ?? []).map((m) => m.name).join("; "),
      (p.assetTypes ?? [])
        .filter((a) => a.supported)
        .map((a) => a.type)
        .join("; "),
      p.halalScreening?.supported ?? false,
      p.halalScreening?.sourceUrl ?? "",
      (p.fees ?? []).length,
      p.minimumInvestment ?? "",
      p.disclosureUrl ?? "",
      p.websiteUrl ?? "",
      p.isAffiliated ?? false,
      p.lastReviewedAt ? new Date(p.lastReviewedAt).toISOString() : "",
      p.createdAt ? new Date(p.createdAt).toISOString() : "",
      p.updatedAt ? new Date(p.updatedAt).toISOString() : "",
    ]);

    triggerDownload(
      toCsvString(headers, rows),
      `providers-${dateStamp}.csv`,
      "text/csv;charset=utf-8",
    );
    showToast(
      "success",
      "Exported CSV",
      `Downloaded ${filteredProviders.length} ${filteredProviders.length === 1 ? "provider" : "providers"}.`,
    );
  };

  // Filtering & Sorting
  const filteredProviders = useMemo(() => {
    let result = providers.filter((p) => {
      // Status filter
      if (filterValues.status !== "all" && p.status !== filterValues.status) {
        return false;
      }
      // Type filter
      if (filterValues.type !== "all" && p.type !== filterValues.type) {
        return false;
      }
      // Country filter
      if (filterValues.country !== "all") {
        if (!p.countries || !p.countries.includes(filterValues.country)) {
          return false;
        }
      }
      // Review filter
      if (filterValues.review !== "all") {
        const days = p.lastReviewedAt
          ? calculateDaysSince(p.lastReviewedAt)
          : null;
        if (filterValues.review === "stale") {
          if (!days || days <= 90) return false;
        } else if (filterValues.review === "never") {
          if (p.lastReviewedAt) return false;
        } else if (filterValues.review === "fresh") {
          if (days === null || days > 90) return false;
        }
      }
      // Screening filter
      if (filterValues.screening !== "all") {
        if (filterValues.screening === "supported") {
          if (!p.halalScreening?.supported) return false;
        } else if (filterValues.screening === "none") {
          if (p.halalScreening?.supported) return false;
        }
      }
      // Query search
      if (filterValues.q.trim()) {
        const query = filterValues.q.trim().toLowerCase();
        const countriesStr = Array.isArray(p.countries)
          ? p.countries.join(" ").toLowerCase()
          : "";
        const match =
          p.name.toLowerCase().includes(query) ||
          p.slug.toLowerCase().includes(query) ||
          countriesStr.includes(query);
        if (!match) return false;
      }
      return true;
    });

    // Sorting
    result.sort((a, b) => {
      if (filterValues.sort === "name") {
        return a.name.localeCompare(b.name);
      }
      if (filterValues.sort === "stale") {
        const aDate = a.lastReviewedAt
          ? new Date(a.lastReviewedAt).getTime()
          : 0;
        const bDate = b.lastReviewedAt
          ? new Date(b.lastReviewedAt).getTime()
          : 0;
        return aDate - bDate;
      }
      if (filterValues.sort === "new") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (filterValues.sort === "countries") {
        return (b.countries?.length || 0) - (a.countries?.length || 0);
      }
      return 0;
    });

    return result;
  }, [providers, filterValues]);

  // Pagination calculation
  const totalItems = filteredProviders.length;
  const totalPages = Math.ceil(totalItems / pagination.limit) || 1;
  const currentPage = Math.min(pagination.page, totalPages);
  const startIndex = (currentPage - 1) * pagination.limit;
  const paginatedProviders = filteredProviders.slice(
    startIndex,
    startIndex + pagination.limit,
  );

  const activeFilterChips = useMemo(() => {
    const chips: { key: keyof typeof filterValues; label: string }[] = [];
    if (filterValues.status !== "all") {
      chips.push({
        key: "status",
        label: `Status: ${statusOptions[filterValues.status]?.label || filterValues.status}`,
      });
    }
    if (filterValues.type !== "all") {
      chips.push({
        key: "type",
        label: `Type: ${typeOptions[filterValues.type] || filterValues.type}`,
      });
    }
    if (filterValues.country !== "all") {
      chips.push({
        key: "country",
        label: `Country: ${filterValues.country}`,
      });
    }
    if (filterValues.review !== "all") {
      chips.push({
        key: "review",
        label: `Review: ${reviewOptions[filterValues.review] || filterValues.review}`,
      });
    }
    if (filterValues.screening !== "all") {
      chips.push({
        key: "screening",
        label: `Screening: ${screeningOptions[filterValues.screening] || filterValues.screening}`,
      });
    }
    return chips;
  }, [filterValues]);

  // Action Handlers
  const handlePublish = (provider: Provider) => {
    startTransition(async () => {
      const res = await publishProvider(provider.id);
      if (res.status === "success") {
        setProviders((prev) =>
          prev.map((p) =>
            p.id === provider.id ? { ...p, status: "published" } : p,
          ),
        );
        setConfirmAction(null);
        showToast(
          "success",
          `${provider.name} published`,
          "It can now appear in Finder results.",
        );
      } else {
        showToast("error", "Failed to change status", res.errors?.form?.[0]);
      }
    });
  };

  const handleUnpublish = (provider: Provider) => {
    startTransition(async () => {
      const res = await unpublishProvider(provider.id);
      if (res.status === "success") {
        setProviders((prev) =>
          prev.map((p) =>
            p.id === provider.id ? { ...p, status: "draft" } : p,
          ),
        );
        setConfirmAction(null);
        showToast(
          "success",
          `${provider.name} moved to draft`,
          "It no longer appears in Finder results.",
        );
      } else {
        showToast("error", "Failed to change status", res.errors?.form?.[0]);
      }
    });
  };

  const handleArchive = (provider: Provider) => {
    startTransition(async () => {
      const res = await archiveProvider(provider.id);
      if (res.status === "success") {
        setProviders((prev) =>
          prev.map((p) =>
            p.id === provider.id ? { ...p, status: "archived" } : p,
          ),
        );
        setConfirmAction(null);
        showToast(
          "success",
          `${provider.name} archived`,
          "You can restore it as a draft.",
        );
      } else {
        showToast("error", "Failed to change status", res.errors?.form?.[0]);
      }
    });
  };

  const handleRestore = (provider: Provider) => {
    startTransition(async () => {
      const res = await unarchiveProvider(provider.id);
      if (res.status === "success") {
        setProviders((prev) =>
          prev.map((p) =>
            p.id === provider.id ? { ...p, status: "draft" } : p,
          ),
        );
        setConfirmAction(null);
        showToast(
          "success",
          `${provider.name} restored`,
          "It's a draft again.",
        );
      } else {
        showToast("error", "Failed to change status", res.errors?.form?.[0]);
      }
    });
  };

  return (
    <>
      {toast && (
        <div className="toasts" aria-live="polite">
          <div
            className={`toast t-${toast.type}`}
            role={toast.type === "error" ? "alert" : "status"}
          >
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
              ×
            </button>
          </div>
        </div>
      )}

      <section data-m="head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <span>Admin</span>
          <ChevronRight
            className="ic"
            width={14}
            height={14}
            strokeWidth={1.5}
          />
          <span aria-current="page">Providers</span>
        </nav>
        <div className="ad-head">
          <div>
            <h1 tabIndex={-1}>Providers</h1>
            <p className="ad-sub">
              Brokers, robo-advisors, managed portfolios and ETF providers:
              where they operate, what they charge, their Shariah-screening
              information and the sources behind it.
            </p>
            <p className="sumline" role="status">
              {providers.length} providers ·{" "}
              {providers.filter((p) => p.status === "published").length}{" "}
              published · {providers.filter((p) => p.status === "draft").length}{" "}
              drafts
            </p>
          </div>
          <div className="ad-act">
            <Link
              href="/admin/providers/new"
              className="btn btn-primary btn-sm"
              data-act="new"
            >
              <Plus className="ic" width={18} height={18} strokeWidth={1.5} />
              Add provider
            </Link>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              data-act="export-csv"
              disabled={filteredProviders.length === 0}
              onClick={() => handleExport("csv")}
            >
              <Download
                className="ic"
                width={18}
                height={18}
                strokeWidth={1.5}
              />
              Export CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              data-act="export-json"
              disabled={filteredProviders.length === 0}
              onClick={() => handleExport("json")}
            >
              <Download
                className="ic"
                width={18}
                height={18}
                strokeWidth={1.5}
              />
              Export JSON
            </button>
          </div>
        </div>
      </section>

      {staleProviders.length > 0 && (
        <section data-m="notice">
          <div className="alert a-warning flat" role="status">
            <TriangleAlert
              className="ic a-ic"
              width={20}
              height={20}
              strokeWidth={1.5}
            />
            <div className="a-body">
              <strong>
                {staleProviders.length} published{" "}
                {staleProviders.length === 1
                  ? "provider hasn't"
                  : "providers haven't"}{" "}
                been reviewed in 90+ days
              </strong>
              <p>
                Their screening and fee data may be out of date. Public results
                show the last-reviewed date.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: "10px" }}
                data-act="show-stale"
                onClick={() => {
                  setFilterValues({ ...filterValues, review: "stale" });
                  setShowFilters(true);
                }}
              >
                Show them
              </button>
            </div>
          </div>
        </section>
      )}

      <section data-m="filters">
        <div className="ad-card fcard">
          <div className="fbar">
            <div className="sbox qsearch">
              <Search
                className="ic lead"
                width={20}
                height={20}
                strokeWidth={1.5}
              />
              <input
                id="pv-q"
                className="inp qq"
                type="search"
                placeholder="Search"
                aria-label="Search providers by name, slug or country"
                autoComplete="off"
                value={filterValues.q}
                onChange={(e) =>
                  setFilterValues({ ...filterValues, q: e.target.value })
                }
              />
            </div>
            <div className="qsort">
              <label className="vh" htmlFor="pv-s">
                Sort providers
              </label>
              <select
                id="pv-s"
                className="sel fsel"
                data-k="sort"
                value={filterValues.sort}
                onChange={(e) =>
                  setFilterValues({ ...filterValues, sort: e.target.value })
                }
              >
                {Object.entries(sortOptions).map(([key, label]) => (
                  <option key={"sort_" + key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm ftoggle"
              data-act="fo"
              aria-expanded={showFilters}
              aria-controls="pv-fp"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Funnel className="ic" width={18} height={18} strokeWidth={1.5} />
              Filters
              {activeFilterChips.length > 0 && ` (${activeFilterChips.length})`}
            </button>
          </div>

          <div className={`${showFilters ? "open" : ""} fpanel`} id="pv-fp">
            <div className="ff">
              <label className="lbl" htmlFor="pv-fs">
                Status
              </label>
              <select
                id="pv-fs"
                className="sel fsel"
                data-k="fs"
                value={filterValues.status}
                onChange={(e) =>
                  setFilterValues({ ...filterValues, status: e.target.value })
                }
              >
                {Object.entries(statusOptions).map(([key, status]) => (
                  <option key={"status_" + key} value={key}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="ff">
              <label className="lbl" htmlFor="pv-ft">
                Type
              </label>
              <select
                id="pv-ft"
                className="sel fsel"
                data-k="ft"
                value={filterValues.type}
                onChange={(e) =>
                  setFilterValues({ ...filterValues, type: e.target.value })
                }
              >
                {Object.entries(typeOptions).map(([key, label]) => (
                  <option key={"type_" + key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="ff">
              <label className="lbl" htmlFor="pv-fc">
                Country
              </label>
              <select
                id="pv-fc"
                className="sel fsel"
                data-k="fc"
                value={filterValues.country}
                onChange={(e) =>
                  setFilterValues({ ...filterValues, country: e.target.value })
                }
              >
                <option value="all">All</option>
                {COUNTRY_FILTER_OPTIONS.map((code) => (
                  <option key={"country_" + code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
            <div className="ff">
              <label className="lbl" htmlFor="pv-fv">
                Review age
              </label>
              <select
                id="pv-fv"
                className="sel fsel"
                data-k="fv"
                value={filterValues.review}
                onChange={(e) =>
                  setFilterValues({ ...filterValues, review: e.target.value })
                }
              >
                {Object.entries(reviewOptions).map(([key, label]) => (
                  <option key={"review_" + key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="ff">
              <label className="lbl" htmlFor="pv-fsc">
                Screening
              </label>
              <select
                id="pv-fsc"
                className="sel fsel"
                data-k="fsc"
                value={filterValues.screening}
                onChange={(e) =>
                  setFilterValues({
                    ...filterValues,
                    screening: e.target.value,
                  })
                }
              >
                {Object.entries(screeningOptions).map(([key, label]) => (
                  <option key={"screening_" + key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeFilterChips.length > 0 && (
            <ul className="achips" aria-label="Active filters">
              {activeFilterChips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    className="chip"
                    onClick={() =>
                      setFilterValues({ ...filterValues, [chip.key]: "all" })
                    }
                  >
                    <span>{chip.label}</span>
                    <X className="ic" width={14} height={14} />
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="link-btn"
                  onClick={resetFilters}
                >
                  Clear all
                </button>
              </li>
            </ul>
          )}

          <p className="gl-c" role="status" aria-live="polite">
            {filteredProviders.length} providers
          </p>
        </div>
      </section>

      <section data-m="table">
        {providers.length === 0 ? (
          <div className="ad-card">
            <div className="state-c gl-none" style={{ padding: "32px 12px" }}>
              <div className="big">
                <Building width={28} height={28} />
              </div>
              <h2 style={{ margin: 0 }}>
                <b>No providers yet</b>
              </h2>
              <p>Add your first provider to get started.</p>
              <div className="btn-row">
                <Link href="/admin/providers/new" className="btn btn-primary">
                  <Plus className="ic" width={18} height={18} /> Add provider
                </Link>
              </div>
            </div>
          </div>
        ) : filteredProviders.length === 0 ? (
          <div className="ad-card">
            <div className="state-c gl-none" style={{ padding: "32px 12px" }}>
              <div className="big">
                <Search width={28} height={28} />
              </div>
              <h2 style={{ margin: 0 }}>
                <b>No providers match</b>
              </h2>
              <p>
                Check the spelling, or clear the filters. If it's new, add it.
              </p>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={resetFilters}
                >
                  Clear search and filters
                </button>
                <Link href="/admin/providers/new" className="btn btn-primary">
                  <Plus className="ic" width={18} height={18} /> Add provider
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="ad-card flush">
            <div className="sl-h" aria-hidden="true">
              <span>Provider</span>
              <span>Countries</span>
              <span>Last reviewed</span>
              <span>Status</span>
              <span></span>
            </div>
            <ul className="sl">
              {paginatedProviders.map((provider) => {
                const isOpen = openTrayId === provider.id;
                const isArchived = provider.status === "archived";
                const days = provider.lastReviewedAt
                  ? calculateDaysSince(provider.lastReviewedAt)
                  : null;
                const isStale = days !== null && days > 90;
                const isConfirming =
                  confirmAction && confirmAction.id === provider.id;
                const countriesArr = Array.isArray(provider.countries)
                  ? provider.countries
                  : [];
                const hasScreening =
                  provider.halalScreening?.supported === true;
                const publishBlockers =
                  provider.status === "draft"
                    ? getPublishBlockers(provider)
                    : [];
                const canPreview = !isArchived && countriesArr.length > 0;

                return (
                  <li
                    key={provider.id}
                    className={`sl-r ${isOpen ? "open" : ""} ${isArchived ? "off" : ""}`}
                    data-row={`p-${provider.slug}`}
                  >
                    <div className="sl-m">
                      <div className="c1">
                        <b>{provider.name}</b>
                        <span>
                          {TYPE_LABELS[provider.type] ?? provider.type}
                        </span>
                        <span className="pid">{provider.slug}</span>
                      </div>
                      <div className="c2">
                        {countriesArr.length > 0 ? (
                          <>
                            {countriesArr.length}{" "}
                            {countriesArr.length === 1
                              ? "country"
                              : "countries"}
                            <small>
                              {countriesArr.map((code) => (
                                <span key={code} className="cc">
                                  {code}
                                </span>
                              ))}
                            </small>
                          </>
                        ) : (
                          <span className="stale">No countries</span>
                        )}
                      </div>
                      <div className="c3">
                        {provider.lastReviewedAt ? (
                          <>
                            {getDateString(provider.lastReviewedAt)}
                            <small>
                              {days} {days === 1 ? "day" : "days"} ago
                              {isStale && (
                                <>
                                  {" "}
                                  · <span className="stale">Stale</span>
                                </>
                              )}
                            </small>
                          </>
                        ) : (
                          <span className="badge b-warn">Never reviewed</span>
                        )}
                      </div>
                      <div className="c4">
                        <span
                          className={`badge b-${statusOptions[provider.status]?.state || "neutral"}`}
                        >
                          {statusOptions[provider.status]?.label ||
                            provider.status}
                        </span>
                        {hasScreening && (
                          <span className="badge b-info">Screening info</span>
                        )}
                      </div>
                      <div className="c5">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          data-act="tray"
                          data-id={provider.id}
                          aria-expanded={isOpen}
                          onClick={() =>
                            setOpenTrayId(isOpen ? null : provider.id)
                          }
                        >
                          {isOpen ? "Close" : "Manage"}
                          <span className="vh"> {provider.name}</span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Tray */}
                    {isOpen && (
                      <div className="qr-tray" id={`tray-${provider.id}`}>
                        <div className="tr-g">
                          {/* Details row */}
                          <div className="tr-a">
                            <span className="lbl">Details</span>
                            <span>
                              {countriesArr.length > 0 ? (
                                <>
                                  <span className="lbl">Countries: </span>
                                  {countriesArr.map((code) => (
                                    <span key={code} className="cc">
                                      {code}
                                    </span>
                                  ))}
                                </>
                              ) : (
                                <span className="stale">No countries set</span>
                              )}
                            </span>
                          </div>

                          {/* Screening info row */}
                          <div className="tr-a">
                            <span className="lbl">Screening</span>
                            <span>
                              {hasScreening ? (
                                <>
                                  Halal screening supported
                                  {provider.halalScreening?.methodology && (
                                    <>
                                      {" "}
                                      · {provider.halalScreening.methodology}
                                    </>
                                  )}
                                  {provider.halalScreening?.sourceUrl ? (
                                    <>
                                      {" "}
                                      ·{" "}
                                      <a
                                        href={provider.halalScreening.sourceUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="link"
                                      >
                                        Source
                                      </a>
                                    </>
                                  ) : !provider.halalScreening?.source ? (
                                    <span className="stale">
                                      {" "}
                                      · No source cited
                                    </span>
                                  ) : null}
                                </>
                              ) : (
                                <span className="stale">
                                  No screening information
                                </span>
                              )}
                            </span>
                          </div>

                          {/* Disclosure URL row */}
                          <div className="tr-a">
                            <span className="lbl">Disclosure</span>
                            <span>
                              {provider.disclosureUrl ? (
                                <a
                                  href={provider.disclosureUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="link"
                                >
                                  {provider.disclosureUrl}
                                </a>
                              ) : (
                                <span className="stale">No disclosure URL</span>
                              )}
                            </span>
                          </div>

                          {/* Affiliate row */}
                          <div className="tr-a">
                            <span className="lbl">Affiliated</span>
                            <span>
                              {provider.isAffiliated ? (
                                <span className="badge b-warn">Affiliate</span>
                              ) : (
                                "Not affiliated"
                              )}
                            </span>
                          </div>

                          {/* Open row */}
                          <div className="tr-a">
                            <span className="lbl">Open</span>
                            <span className="tr-l">
                              <Link
                                href={`/admin/providers/${provider.id}/edit`}
                                className="btn btn-secondary btn-sm"
                              >
                                <Pencil className="ic" width={16} height={16} />{" "}
                                Edit
                              </Link>
                              <a
                                href={`/find`}
                                target="_blank"
                                rel="noreferrer"
                                className={`btn btn-ghost btn-sm ${!canPreview ? "disabled" : ""}`}
                                aria-disabled={!canPreview}
                                tabIndex={!canPreview ? -1 : undefined}
                              >
                                <Eye className="ic" width={16} height={16} />{" "}
                                Preview
                              </a>
                            </span>
                          </div>

                          {/* Publish blockers */}
                          {provider.status === "draft" &&
                            publishBlockers.length > 0 && (
                              <div className="tr-a">
                                <span className="lbl">Blockers</span>
                                <ul className="esum">
                                  {publishBlockers.map((b, i) => (
                                    <li key={i}>{b}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                          {/* Status row */}
                          <div className="tr-a">
                            <span className="lbl">Status</span>
                            <div className="tr-s">
                              {isConfirming ? (
                                <div
                                  className="qr-cf"
                                  role="group"
                                  aria-label={`Confirm: ${confirmAction.type}`}
                                >
                                  <p>
                                    {confirmAction.type === "publish" && (
                                      <>
                                        <b>Publish {provider.name}?</b> It can
                                        appear in Finder results.
                                      </>
                                    )}
                                    {confirmAction.type === "draft" && (
                                      <>
                                        <b>Move {provider.name} to draft?</b> It
                                        no longer appears in Finder results.
                                      </>
                                    )}
                                    {confirmAction.type === "archive" && (
                                      <>
                                        <b>Archive {provider.name}?</b> It
                                        leaves the Finder and admin lists by
                                        default. You can restore it as a draft.
                                      </>
                                    )}
                                    {confirmAction.type === "restore" && (
                                      <>
                                        <b>Restore {provider.name}?</b> It
                                        becomes a draft again.
                                      </>
                                    )}
                                  </p>
                                  <div className="btn-row">
                                    <button
                                      type="button"
                                      className={`btn ${
                                        confirmAction.type === "publish"
                                          ? "btn-primary"
                                          : "btn-secondary"
                                      } btn-sm`}
                                      disabled={isPending}
                                      onClick={() => {
                                        if (confirmAction.type === "publish")
                                          handlePublish(provider);
                                        else if (confirmAction.type === "draft")
                                          handleUnpublish(provider);
                                        else if (
                                          confirmAction.type === "archive"
                                        )
                                          handleArchive(provider);
                                        else if (
                                          confirmAction.type === "restore"
                                        )
                                          handleRestore(provider);
                                      }}
                                    >
                                      {isPending ? (
                                        <>
                                          <Loader2
                                            className="ic animate-spin"
                                            width={14}
                                            height={14}
                                          />{" "}
                                          Working…
                                        </>
                                      ) : confirmAction.type === "publish" ? (
                                        "Publish"
                                      ) : confirmAction.type === "draft" ? (
                                        "Move to draft"
                                      ) : confirmAction.type === "archive" ? (
                                        "Archive"
                                      ) : (
                                        "Restore"
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-sm"
                                      disabled={isPending}
                                      onClick={() => setConfirmAction(null)}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : provider.status === "draft" ? (
                                <div className="btn-row">
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={
                                      isPending || publishBlockers.length > 0
                                    }
                                    title={
                                      publishBlockers.length > 0
                                        ? publishBlockers.join(" ")
                                        : undefined
                                    }
                                    onClick={() =>
                                      setConfirmAction({
                                        id: provider.id,
                                        type: "publish",
                                      })
                                    }
                                  >
                                    <Send
                                      className="ic"
                                      width={16}
                                      height={16}
                                    />{" "}
                                    Publish
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    disabled={isPending}
                                    onClick={() =>
                                      setConfirmAction({
                                        id: provider.id,
                                        type: "archive",
                                      })
                                    }
                                  >
                                    <Archive
                                      className="ic"
                                      width={16}
                                      height={16}
                                    />{" "}
                                    Archive
                                  </button>
                                </div>
                              ) : provider.status === "published" ? (
                                <div className="btn-row">
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={isPending}
                                    onClick={() =>
                                      setConfirmAction({
                                        id: provider.id,
                                        type: "draft",
                                      })
                                    }
                                  >
                                    <Undo
                                      className="ic"
                                      width={16}
                                      height={16}
                                    />{" "}
                                    Move to draft
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    disabled={isPending}
                                    onClick={() =>
                                      setConfirmAction({
                                        id: provider.id,
                                        type: "archive",
                                      })
                                    }
                                  >
                                    <Archive
                                      className="ic"
                                      width={16}
                                      height={16}
                                    />{" "}
                                    Archive
                                  </button>
                                </div>
                              ) : (
                                // archived
                                <div className="btn-row">
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={isPending}
                                    onClick={() =>
                                      setConfirmAction({
                                        id: provider.id,
                                        type: "restore",
                                      })
                                    }
                                  >
                                    <Undo
                                      className="ic"
                                      width={16}
                                      height={16}
                                    />{" "}
                                    Restore as draft
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Pager controls — always shown */}
            <div className="pager">
              <div className="pg-info" role="status" aria-live="polite">
                Showing {totalItems === 0 ? 0 : startIndex + 1}–
                {Math.min(startIndex + pagination.limit, totalItems)} of{" "}
                {totalItems}
              </div>
              <div className="pg-size">
                <label htmlFor="pv-ps">Per page</label>
                <select
                  id="pv-ps"
                  className="sel ps"
                  value={pagination.limit}
                  onChange={(e) =>
                    setPagination((prev) => ({
                      ...prev,
                      limit: Number(e.target.value),
                      page: 1,
                    }))
                  }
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
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      page: Math.max(1, prev.page - 1),
                    }))
                  }
                >
                  <ChevronLeft className="ic" width={18} height={18} />
                  Previous
                </button>
                <span className="pg-n">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      page: Math.min(totalPages, prev.page + 1),
                    }))
                  }
                >
                  Next <ChevronRight className="ic" width={18} height={18} />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
