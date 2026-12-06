"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  CircleCheck,
  Pen,
  Loader2,
  TriangleAlert,
  Info,
  CircleX,
} from "lucide-react";
import { Provider } from "@sahihfolio/database";
import { FeeKinds } from "@sahihfolio/shared";
import {
  updateProvider,
  publishProvider,
  unpublishProvider,
  archiveProvider,
  unarchiveProvider,
} from "@/lib/providers/actions";
import { statusOptions } from "../../../constants";
import { calculateDaysSince, getDateString } from "src/lib/date-utils";
import ProviderEditForm, {
  FeeValue,
  ProviderFormData,
} from "./provider-edit-form";
import ProviderEditSide from "./provider-edit-side";

const STALE_DAYS = 90;

type AvailableCountry = { code: string; name: string; status: string };

function getInitialFormData(provider: Provider): ProviderFormData {
  // Extract simple string values from structured DB fields
  const marketNames = (provider.markets ?? []).map((m) => m.name);
  const assetTypeNames = (provider.assetTypes ?? []).map((a) => a.type);

  // Extract fees by kind
  const fees = provider.fees ?? [];
  const defaultRetrievedAt = provider.updatedAt
    ? new Date(provider.updatedAt)
    : new Date(0);
  const getFee = (kind: FeeKinds, defaultLabel: string): FeeValue => {
    const existing = fees.find((f) => f.kind === kind);
    return {
      kind,
      label: existing?.label ?? defaultLabel,
      value: existing?.value ?? "",
      currency: existing?.currency ?? "",
      frequency: existing?.frequency ?? "variable",
      conditions: existing?.conditions ?? "",
      source: existing?.source ?? {
        id: "",
        url: "",
        label: "",
        sourceType: "other",
        retrievedAt: defaultRetrievedAt,
      },
    };
  };

  // Account requirements as simple strings
  const reqStrings =
    (provider.accountRequirements ?? []).map((r) => r.requirement).length > 0
      ? (provider.accountRequirements ?? []).map((r) => r.requirement)
      : [""];

  const pros = (provider.pros ?? []).length > 0 ? provider.pros : [""];
  const cons = (provider.cons ?? []).length > 0 ? provider.cons : [""];

  return {
    name: provider.name,
    type: provider.type,
    slug: provider.slug,
    disclosureUrl: provider.disclosureUrl ?? "",
    lastReviewedAt: provider.lastReviewedAt
      ? new Date(provider.lastReviewedAt).toISOString().slice(0, 10)
      : "",
    countries: provider.countries ?? [],
    markets: marketNames,
    assetTypes: assetTypeNames,
    halalScreening: {
      supported:
        provider.halalScreening?.supported === true
          ? "yes"
          : provider.halalScreening?.supported === false
            ? "no"
            : "",
      methodology: provider.halalScreening?.methodology ?? "",
      sourceUrl: provider.halalScreening?.sourceUrl ?? "",
      notes: provider.halalScreening?.notes ?? "",
    },
    fees: {
      trading: getFee("trading", "Trading"),
      management: getFee("management", "Management"),
      platform: getFee("platform", "Platform"),
      fx: getFee("fx", "Currency conversion"),
      custody: getFee("custody", "Custody"),
      withdrawal: getFee("withdrawal", "Withdrawal"),
      deposit: getFee("deposit", "Deposit"),
      inactivity: getFee("inactivity", "Inactivity"),
      trustee: getFee("trustee", "Trustee"),
      administration: getFee("administration", "Administration"),
      sales: getFee("sales", "Sales"),
      performance: getFee("performance", "Performance"),
      switching: getFee("switching", "Switching"),
      transfer: getFee("transfer", "Transfer"),
      other: getFee("other", "Other fees"),
    },
    minimumInvestment: provider.minimumInvestment ?? "",
    accountRequirements: reqStrings,
    pros,
    cons,
  };
}

function isDirtyCheck(a: ProviderFormData, b: ProviderFormData): boolean {
  return JSON.stringify(a) !== JSON.stringify(b);
}

export default function ProviderEditContent({
  provider: initialProvider,
  availableCountries,
}: {
  provider: Provider;
  availableCountries: AvailableCountry[];
}) {
  const [provider, setProvider] = useState<Provider>(initialProvider);
  const [initialFormData] = useState<ProviderFormData>(() =>
    getInitialFormData(initialProvider),
  );
  const [formData, setFormData] = useState<ProviderFormData>(initialFormData);
  const [savedFormData, setSavedFormData] =
    useState<ProviderFormData>(initialFormData);
  const [isPending, startTransition] = useTransition();
  const [confirmAction, setConfirmAction] = useState<
    "publish" | "draft" | "archive" | null
  >(null);
  const [toast, setToast] = useState<{
    type: "success" | "error" | "warning" | "info";
    title: string;
    body?: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

  const isArchived = provider.status === "archived";

  const isDirty = isDirtyCheck(formData, savedFormData);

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

  const handleMarkReviewed = () => {
    const today = new Date().toISOString().slice(0, 10);
    setFormData((prev) => ({ ...prev, lastReviewedAt: today }));
    showToast(
      "info",
      "Review date updated",
      "Last reviewed is today. Save to keep it.",
    );
  };

  const handleSave = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!isDirty || isArchived || isPending) return;
    setErrors(null);

    // export const FEE_KINDS = [
    //   "trading",
    //   "management",
    //   "platform",
    //   "fx",
    //   "custody",
    //   "withdrawal",
    //   "deposit",
    //   "inactivity",
    //   "trustee",
    //   "administration",
    //   "sales",
    //   "performance",
    //   "switching",
    //   "transfer",
    //   "other",
    // ] as const;
    startTransition(async () => {
      const data = new FormData();
      data.append("id", provider.id);
      data.append("name", formData.name);
      data.append("type", formData.type);
      data.append("slug", formData.slug);
      data.append("disclosureUrl", formData.disclosureUrl);
      data.append("lastReviewedAt", formData.lastReviewedAt);
      data.append("countries", JSON.stringify(formData.countries));
      data.append("markets", JSON.stringify(formData.markets));
      data.append("assetTypes", JSON.stringify(formData.assetTypes));
      data.append("screeningSupported", formData.halalScreening.supported);
      data.append("screeningMethodology", formData.halalScreening.methodology);
      data.append("screeningSourceUrl", formData.halalScreening.sourceUrl);
      data.append("screeningNotes", formData.halalScreening.notes);
      data.append("fees", JSON.stringify(Object.values(formData.fees)));
      data.append("minimumInvestment", formData.minimumInvestment);
      data.append(
        "accountRequirements",
        JSON.stringify(formData.accountRequirements),
      );
      data.append("pros", JSON.stringify(formData.pros));
      data.append("cons", JSON.stringify(formData.cons));

      const res = await updateProvider(null, data);
      if (res.status === "success") {
        setSavedFormData(formData);
        setProvider((prev) => ({
          ...prev,
          name: formData.name,
          type: formData.type as Provider["type"],
          updatedAt: new Date(),
        }));
        showToast(
          "success",
          `${formData.name} saved`,
          provider.status === "published"
            ? "Changes are live in Finder results."
            : "Your changes are saved.",
        );
      } else {
        const errorMsg =
          res.errors && "form" in res.errors
            ? res.errors.form?.[0]
            : "Could not save provider.";
        setErrors(res.errors ?? null);
        showToast("error", "Error saving", errorMsg);
      }
    });
  };

  const handlePublish = async () => {
    setConfirmAction(null);
    startTransition(async () => {
      const res = await publishProvider(provider.id);
      if (res.status === "success") {
        setSavedFormData(formData);
        setProvider((prev) => ({ ...prev, status: "published" }));
        showToast(
          "success",
          `${provider.name} published`,
          `It can now appear in Finder results for ${formData.countries.join(", ")}.`,
        );
      } else {
        setErrors(res.errors ?? null);
        showToast("error", "Failed to publish", res.errors?.form?.[0]);
      }
    });
  };

  const handleUnpublish = async () => {
    setConfirmAction(null);
    startTransition(async () => {
      const res = await unpublishProvider(provider.id);
      if (res.status === "success") {
        setSavedFormData(formData);
        setProvider((prev) => ({ ...prev, status: "draft" }));
        showToast(
          "success",
          `${provider.name} moved to draft`,
          "It no longer appears in Finder results.",
        );
      } else {
        setErrors(res.errors ?? null);
        showToast("error", "Failed to update status", res.errors?.form?.[0]);
      }
    });
  };

  const handleArchive = async () => {
    setConfirmAction(null);
    startTransition(async () => {
      const res = await archiveProvider(provider.id);
      if (res.status === "success") {
        setSavedFormData(formData);
        setProvider((prev) => ({ ...prev, status: "archived" }));
        showToast(
          "success",
          `${provider.name} archived`,
          "You can restore it as a draft.",
        );
      } else {
        setErrors(res.errors ?? null);
        showToast("error", "Failed to archive", res.errors?.form?.[0]);
      }
    });
  };

  const handleUnarchive = async () => {
    startTransition(async () => {
      const res = await unarchiveProvider(provider.id);
      if (res.status === "success") {
        setSavedFormData(formData);
        setProvider((prev) => ({ ...prev, status: "draft" }));
        showToast(
          "success",
          `${provider.name} restored`,
          "It's a draft again. Edit it, then publish when ready.",
        );
      } else {
        showToast("error", "Failed to restore", res.errors?.form?.[0]);
      }
    });
  };

  const lastReviewedAt = formData.lastReviewedAt
    ? new Date(formData.lastReviewedAt)
    : null;

  const daysSinceReview = lastReviewedAt
    ? calculateDaysSince(lastReviewedAt)
    : null;

  const isStale = daysSinceReview !== null && daysSinceReview > STALE_DAYS;

  const PROVIDER_TYPE_LABELS: Record<string, string> = {
    broker: "Broker",
    robo_advisor: "Robo-advisor",
    managed_portfolio: "Managed portfolio",
    etf_provider: "ETF provider",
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

      {/* Head */}
      <section data-m="head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/admin/providers">Providers</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{provider.name}</span>
        </nav>
        <div className="ad-head">
          <div>
            <h1 tabIndex={-1}>{provider.name}</h1>
            <div className="hb">
              <span
                className={`badge b-${statusOptions[provider.status as keyof typeof statusOptions]?.state ?? "neutral"}`}
              >
                {statusOptions[provider.status as keyof typeof statusOptions]
                  ?.label ?? provider.status}
              </span>
              <span className="badge b-neutral">
                {PROVIDER_TYPE_LABELS[provider.type] ?? provider.type}
              </span>
              <span className="muted">
                {lastReviewedAt
                  ? `Last reviewed ${getDateString(lastReviewedAt)}`
                  : "Never reviewed"}
              </span>
            </div>
          </div>
          <div className="ad-act hact">
            <span className="sv-w" role="status">
              {isPending ? (
                <span className="svl">
                  <Loader2 className="ic animate-spin" width={14} height={14} />
                  Saving…
                </span>
              ) : isDirty ? (
                <span className="svl dirty">
                  <Pen className="ic" width={14} height={14} /> Unsaved changes
                </span>
              ) : (
                <span className="svl">
                  <CircleCheck className="ic" width={14} height={14} /> No
                  changes
                </span>
              )}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isArchived || isPending}
              onClick={handleMarkReviewed}
            >
              <CircleCheck className="ic" width={18} height={18} />
              Mark as reviewed today
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!isDirty || isArchived || isPending}
              onClick={() => handleSave()}
            >
              Save changes
            </button>
          </div>
        </div>
      </section>

      {/* Notices */}
      <section data-m="notice" style={{ marginBottom: "16px" }}>
        {isArchived && (
          <div className="alert a-info flat" role="status">
            <Info className="ic" width={20} height={20} />
            <div className="a-body">
              <strong>This provider is archived</strong>
              <p>
                It isn't in Finder results, and it can't be edited. Restore it
                as a draft to make changes.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginLeft: "auto", flexShrink: 0 }}
              onClick={handleUnarchive}
              disabled={isPending}
            >
              Restore as draft
            </button>
          </div>
        )}
        {!isArchived && provider.status === "published" && isStale && (
          <div className="alert a-warning flat" role="status">
            <TriangleAlert className="ic" width={20} height={20} />
            <div className="a-body">
              <strong>Last reviewed {daysSinceReview} days ago</strong>
              <p>
                Check the fees and screening information. Then use "Mark as
                reviewed today".
              </p>
            </div>
          </div>
        )}
        {!isArchived && provider.status === "published" && isDirty && (
          <div
            className="alert a-info flat"
            role="status"
            style={{ marginTop: "8px" }}
          >
            <Info className="ic" width={20} height={20} />
            <div className="a-body">
              <strong>This provider is published</strong>
              <span>
                {" "}
                Saved changes appear in Finder results straight away.
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Form + Sidebar */}
      <div data-m="form">
        {errors && (
          <div className="alert a-error flat" role="alert">
            <CircleX className="ic a-ic" width={20} height={20} />
            <div className="a-body">
              <strong>
                Fix {Object.keys(errors).length} thing
                {Object.keys(errors).length !== 1 ? "s" : ""} to save
              </strong>
              <ul className="esum">
                {Object.entries(errors).map(([field, msgs]) => (
                  <li key={field}>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        const el = document.querySelector(`[name="${field}"]`);
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {msgs[0]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        <div className="nw">
          <ProviderEditForm
            provider={provider}
            data={formData}
            onChange={setFormData}
            onSubmit={handleSave}
            isBusy={isPending}
            disabled={isArchived}
            availableCountries={availableCountries}
          />
          <ProviderEditSide
            provider={provider}
            handlePublish={handlePublish}
            handleUnpublish={handleUnpublish}
            handleArchive={handleArchive}
            handleUnarchive={handleUnarchive}
            confirmAction={confirmAction}
            setConfirmAction={setConfirmAction}
            isBusy={isPending}
          />
        </div>
      </div>
    </>
  );
}
