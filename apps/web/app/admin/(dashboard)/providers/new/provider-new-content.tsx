"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CircleCheck, Clock, CircleX, Info, Pen, Plus } from "lucide-react";
import { Provider } from "@sahihfolio/database";
import { FeeKinds } from "@sahihfolio/shared";
import { createProvider } from "@/lib/providers/actions";
import { calculateDaysSince } from "src/lib/date-utils";
import ProviderEditForm, {
  FeeValue,
  ProviderFormData,
} from "../[id]/edit/provider-edit-form";

const STALE_DAYS = 90;
const HTTPS_REGEX = /^https:\/\/[^\s/]+\.[^\s/]{2,}(\/\S*)?$/i;

type AvailableCountry = { code: string; name: string; status: string };
type ExistingProvider = { id: string; name: string; slug: string };

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function makeEmptyFee(kind: FeeKinds, label: string): FeeValue {
  return {
    kind,
    label,
    value: "",
    currency: "",
    frequency: "variable",
    conditions: "",
    source: {
      id: "",
      url: "",
      label: "",
      sourceType: "other",
      retrievedAt: new Date(0),
    },
  };
}

function createEmptyFormData(): ProviderFormData {
  return {
    name: "",
    type: "",
    slug: "",
    disclosureUrl: "",
    lastReviewedAt: new Date().toISOString().slice(0, 10),
    countries: [],
    markets: [],
    assetTypes: [],
    halalScreening: {
      supported: "",
      methodology: "",
      sourceUrl: "",
      notes: "",
    },
    fees: {
      trading: makeEmptyFee("trading", "Trading"),
      management: makeEmptyFee("management", "Management"),
      platform: makeEmptyFee("platform", "Platform"),
      fx: makeEmptyFee("fx", "Currency conversion"),
      custody: makeEmptyFee("custody", "Custody"),
      withdrawal: makeEmptyFee("withdrawal", "Withdrawal"),
      deposit: makeEmptyFee("deposit", "Deposit"),
      inactivity: makeEmptyFee("inactivity", "Inactivity"),
      trustee: makeEmptyFee("trustee", "Trustee"),
      administration: makeEmptyFee("administration", "Administration"),
      sales: makeEmptyFee("sales", "Sales"),
      performance: makeEmptyFee("performance", "Performance"),
      switching: makeEmptyFee("switching", "Switching"),
      transfer: makeEmptyFee("transfer", "Transfer"),
      other: makeEmptyFee("other", "Other fees"),
    },
    minimumInvestment: "",
    accountRequirements: [""],
    pros: [""],
    cons: [""],
  };
}

const DRAFT_PROVIDER_PLACEHOLDER: Provider = {
  id: "",
  slug: "",
  name: "",
  type: "broker",
  countries: [],
  markets: [],
  assetTypes: [],
  fees: [],
  accountRequirements: [],
  halalScreening: { supported: false },
  minimumInvestment: null,
  pros: [],
  cons: [],
  websiteUrl: null,
  disclosureUrl: "",
  isAffiliated: false,
  status: "draft",
  lastReviewedAt: new Date(),
  reviewStatus: "draft",
  reviewedBy: null,
  reviewedAt: null,
  reviewWindowDays: 180,
  createdAt: new Date(),
  updatedAt: new Date(),
};

export default function ProviderNewContent({
  availableCountries,
  existingProviders,
}: {
  availableCountries: AvailableCountry[];
  existingProviders: ExistingProvider[];
}) {
  const [formData, setFormData] = useState<ProviderFormData>(() =>
    createEmptyFormData(),
  );
  const [slugTouched, setSlugTouched] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [createdProvider, setCreatedProvider] = useState<{
    id: string;
    name: string;
    slug: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error" | "warning" | "info";
    title: string;
    body?: string;
  } | null>(null);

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

  const handleFormChange = (next: ProviderFormData) => {
    if (next.slug !== formData.slug) {
      setSlugTouched(true);
    } else if (!slugTouched && next.name !== formData.name) {
      next = { ...next, slug: slugify(next.name) };
    }
    setFormData(next);
  };

  const duplicateProvider = formData.slug.trim()
    ? existingProviders.find((p) => p.slug === formData.slug.trim())
    : undefined;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;
    setErrors(null);

    startTransition(async () => {
      const data = new FormData();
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

      const res = await createProvider(null, data);
      if (res.status === "success" && res.provider) {
        setCreatedProvider(res.provider);
        showToast(
          "success",
          `${res.provider.name} created`,
          "It's a draft. Publish it from the list when it's ready.",
        );
      } else {
        const errorMsg =
          res.errors && "form" in res.errors
            ? res.errors.form?.[0]
            : "Check the highlighted fields and try again.";
        setErrors(res.errors ?? null);
        showToast("error", "Could not create provider", errorMsg);
      }
    });
  };

  const handleAddAnother = () => {
    setFormData(createEmptyFormData());
    setSlugTouched(false);
    setErrors(null);
    setCreatedProvider(null);
  };

  const daysSinceReview = formData.lastReviewedAt
    ? calculateDaysSince(new Date(formData.lastReviewedAt))
    : null;

  const readinessChecklist: [string, boolean][] = [
    [
      "Reviewed in the last 90 days",
      daysSinceReview !== null &&
        daysSinceReview >= 0 &&
        daysSinceReview <= STALE_DAYS,
    ],
    ["A disclosure link", HTTPS_REGEX.test(formData.disclosureUrl.trim())],
    ["At least one supported country", formData.countries.length > 0],
    [
      "A source for the screening claim",
      formData.halalScreening.supported === "no" ||
        (formData.halalScreening.supported === "yes" &&
          HTTPS_REGEX.test(formData.halalScreening.sourceUrl.trim())),
    ],
  ];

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
          <Link href="/admin/providers">Providers</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Add provider</span>
        </nav>
        <div className="ad-head">
          <div>
            <h1 tabIndex={-1}>Add a provider</h1>
            <p className="ad-sub">
              It starts as a draft. Publish it from the list once it's ready.
            </p>
          </div>
        </div>
      </section>

      {createdProvider ? (
        <div className="ad-card">
          <div className="state-c" style={{ padding: "28px 12px" }}>
            <div className="big" style={{ color: "var(--pos)" }}>
              <CircleCheck className="ic" width={30} height={30} />
            </div>
            <h2 style={{ margin: 0 }} tabIndex={-1}>
              {createdProvider.name} created
            </h2>
            <p>
              It's a draft. Check what's still needed, then publish it from the
              list.
            </p>
            <div className="btn-row">
              <Link
                href={`/admin/providers/${createdProvider.id}/edit`}
                className="btn btn-primary"
              >
                <Pen className="ic" width={18} height={18} /> Open{" "}
                {createdProvider.name}
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAddAnother}
              >
                <Plus className="ic" width={18} height={18} /> Add another
              </button>
              <Link href="/admin/providers" className="btn btn-ghost">
                Back to the list
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div data-m="form">
          {errors && (
            <div className="alert a-error flat" role="alert">
              <CircleX className="ic a-ic" width={20} height={20} />
              <div className="a-body">
                <strong>
                  Fix {Object.keys(errors).length} thing
                  {Object.keys(errors).length !== 1 ? "s" : ""} to create it
                </strong>
                <ul className="esum">
                  {Object.entries(errors).map(([field, msgs]) => (
                    <li key={field}>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          const el = document.querySelector(
                            `[name="${field}"]`,
                          );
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

          {duplicateProvider && (
            <div
              className="alert a-warning flat"
              role="status"
              style={{ marginBottom: "16px" }}
            >
              <Info className="ic a-ic" width={20} height={20} />
              <div className="a-body">
                <strong>{duplicateProvider.name} already uses this slug</strong>
                <p>
                  <Link
                    href={`/admin/providers/${duplicateProvider.id}/edit`}
                    className="link-btn"
                  >
                    Open {duplicateProvider.name}
                  </Link>{" "}
                  to edit it instead.
                </p>
              </div>
            </div>
          )}

          <div className="nw">
            <ProviderEditForm
              provider={DRAFT_PROVIDER_PLACEHOLDER}
              data={formData}
              onChange={handleFormChange}
              onSubmit={handleSubmit}
              isBusy={isPending}
              availableCountries={availableCountries}
              submitLabel="Create draft"
              busyLabel="Creating…"
              cancelLabel="Cancel"
            />
            <aside className="rdy" aria-labelledby="new-provider-ready">
              <h2 id="new-provider-ready">Before you publish</h2>
              <p className="hint" style={{ margin: "0 0 8px" }}>
                You can create the draft without these.
              </p>
              <ul className="rl">
                {readinessChecklist.map(([label, ok]) => (
                  <li key={label} className={ok ? "ok" : ""}>
                    {ok ? (
                      <CircleCheck className="ic" width={18} height={18} />
                    ) : (
                      <Clock className="ic" width={18} height={18} />
                    )}
                    <span>
                      {label}
                      <span className="vh">
                        {ok ? ", done" : ", still needed"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="hint" style={{ margin: "8px 0 0" }}>
                A reviewer is recorded when you save a review.
              </p>
            </aside>
          </div>
        </div>
      )}
    </>
  );
}
