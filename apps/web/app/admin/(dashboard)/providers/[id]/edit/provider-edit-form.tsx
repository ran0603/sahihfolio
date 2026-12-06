"use client";

import { KeyboardEvent, useRef } from "react";
import Link from "next/link";
import { Plus, Trash, X } from "lucide-react";
import { Provider } from "@sahihfolio/database";
import {
  CONFIDENCE_LEVELS,
  ConfidenceLevel,
  FeeKinds,
  SOURCE_TYPES,
  Source,
  SourceType,
} from "@sahihfolio/shared";

export type FeeValue = {
  kind: FeeKinds;
  label: string;
  value: string;
  source: Source;
  currency: string;
  frequency: "per_trade" | "per_year" | "per_month" | "one_time" | "variable";
  conditions: string;
};
export type ProviderFormData = {
  name: string;
  type: string;
  slug: string;
  disclosureUrl: string;
  lastReviewedAt: string;
  countries: string[];
  markets: string[];
  assetTypes: string[];
  halalScreening: {
    supported: "yes" | "no" | "";
    methodology: string;
    sourceUrl: string;
    notes: string;
  };
  fees: {
    trading: FeeValue;
    management: FeeValue;
    platform: FeeValue;
    fx: FeeValue;
    custody: FeeValue;
    withdrawal: FeeValue;
    deposit: FeeValue;
    inactivity: FeeValue;
    trustee: FeeValue;
    administration: FeeValue;
    sales: FeeValue;
    performance: FeeValue;
    switching: FeeValue;
    transfer: FeeValue;
    other: FeeValue;
  };
  minimumInvestment: string;
  accountRequirements: string[];
  pros: string[];
  cons: string[];
};

type AvailableCountry = { code: string; name: string; status: string };

const PROVIDER_TYPES: [string, string][] = [
  ["broker", "Broker"],
  ["robo_advisor", "Robo-advisor"],
  ["managed_portfolio", "Managed portfolio"],
  ["etf_provider", "ETF provider"],
];

const FEE_FIELDS: [keyof ProviderFormData["fees"], string, string][] = [
  ["trading", "Trading", "e.g. 0.1% per trade, minimum 1 USD"],
  ["management", "Management", "e.g. 0.45% a year"],
  ["platform", "Platform", "e.g. 0.45% a year"],
  ["fx", "Currency conversion", "e.g. 0.5% over the market rate"],
  ["custody", "Custody", "e.g. None"],
  ["withdrawal", "Withdrawal", "e.g. 10 USD to close an account"],
  ["deposit", "Deposit", "e.g. 10 USD to start an account"],
  [
    "inactivity",
    "Inactivity",
    "e.g. No charge for accounts with no activity for 12 months",
  ],
  ["trustee", "Trustee", "e.g. 10 USD charge a trustee"],
  ["administration", "Administration", "e.g. 10 USD for administrative fee"],
  ["sales", "Sales", "e.g. 10 USD for sales fee"],
  ["performance", "Performance", "e.g. 10 USD for performance fee"],
  ["switching", "Switching", "e.g. 10 USD to switch account"],
  ["transfer", "Transfer", "e.g. 10 USD to transfer account"],
  ["other", "Other fees", "e.g. 10 USD for other fees"],
];

const MARKET_SUGGESTIONS = [
  "Bursa Malaysia",
  "NYSE",
  "Nasdaq",
  "LSE",
  "Tadawul",
  "SGX",
  "ASX",
  "TSX",
];

const ASSET_SUGGESTIONS = [
  "stocks",
  "etfs",
  "mutual_funds",
  "sukuk",
  "managed_portfolio",
  "reits",
  "crypto",
  "other",
];

function TagInput({
  id,
  value,
  onChange,
  suggestions,
  placeholder,
  disabled,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
  suggestions: string[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const addTag = (raw: string) => {
    const v = raw.replace(/,/g, "").trim();
    if (!v) return;
    if (value.some((t) => t.toLowerCase() === v.toLowerCase())) return;
    if (value.length >= 12) return;
    onChange([...value, v]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag((e.target as HTMLInputElement).value);
    } else if (
      e.key === "Backspace" &&
      !(e.target as HTMLInputElement).value &&
      value.length > 0
    ) {
      onChange(value.slice(0, -1));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value.trim()) addTag(e.target.value);
  };

  const availableSuggestions = suggestions.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
  );

  const dlId = `${id}-dl`;

  return (
    <div className="tags" onClick={() => inputRef.current?.focus()}>
      <ul className="tl" aria-label="Selected">
        {value.map((t, i) => (
          <li key={i + "_tag"} className="tag">
            {t}
            <button
              type="button"
              className="tx"
              aria-label={`Remove ${t}`}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onChange(value.filter((_, idx) => idx !== i));
              }}
            >
              <X width={14} height={14} />
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={inputRef}
        id={id}
        className="tagin"
        type="text"
        maxLength={40}
        list={dlId}
        placeholder={
          value.length > 0
            ? "Add another"
            : (placeholder ?? "Type and press Enter")
        }
        autoComplete="off"
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        disabled={disabled}
      />
      <datalist id={dlId}>
        {availableSuggestions.map((s) => (
          <option key={s + "_suggestion"} value={s} />
        ))}
      </datalist>
    </div>
  );
}

function RepeatingList({
  legend,
  hint,
  placeholder,
  values,
  onChange,
  disabled,
  addLabel,
}: {
  legend: string;
  hint: string;
  placeholder: string;
  values: string[];
  onChange: (v: string[]) => void;
  disabled?: boolean;
  addLabel: string;
}) {
  return (
    <fieldset className="srcf">
      <legend>{legend}</legend>
      <p className="hint" style={{ marginTop: "0" }}>
        {hint}
      </p>
      <ul className="rows">
        {values.map((v, i) => (
          <li key={i + "_lrow"} className="lrow">
            <div className="fld">
              <label className="vh" htmlFor={`${legend.toLowerCase()}-${i}`}>
                {legend}, item {i + 1}
              </label>
              <input
                id={`${legend.toLowerCase()}-${i}`}
                className="inp"
                type="text"
                maxLength={220}
                placeholder={placeholder}
                value={v}
                autoComplete="off"
                disabled={disabled}
                onChange={(e) => {
                  const next = [...values];
                  next[i] = e.target.value;
                  onChange(next);
                }}
              />
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Remove item ${i + 1} from ${legend.toLowerCase()}`}
              disabled={disabled || (values.length <= 1 && !v)}
              onClick={() => {
                const next = values.filter((_, idx) => idx !== i);
                onChange(next.length === 0 ? [""] : next);
              }}
            >
              <Trash width={20} height={20} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={disabled || values.length >= 10}
        onClick={() => onChange([...values, ""])}
      >
        <Plus width={18} height={18} /> {addLabel}
      </button>
    </fieldset>
  );
}

export default function ProviderEditForm({
  provider,
  data,
  onChange,
  onSubmit,
  isBusy,
  disabled,
  availableCountries,
  submitLabel = "Save changes",
  busyLabel = "Saving…",
  cancelLabel = "Back to the list",
}: {
  provider: Provider;
  data: ProviderFormData;
  onChange: (d: ProviderFormData) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isBusy?: boolean;
  disabled?: boolean;
  availableCountries: AvailableCountry[];
  submitLabel?: string;
  busyLabel?: string;
  cancelLabel?: string;
}) {
  const set = <K extends keyof ProviderFormData>(
    key: K,
    value: ProviderFormData[K],
  ) => onChange({ ...data, [key]: value });

  const setFee = <K extends keyof FeeValue>(
    key: keyof ProviderFormData["fees"],
    field: K,
    value: FeeValue[K],
  ) =>
    onChange({
      ...data,
      fees: {
        ...data.fees,
        [key]: { ...data.fees[key], [field]: value },
      },
    });

  const setFeeSource = <K extends keyof Source>(
    key: keyof ProviderFormData["fees"],
    field: K,
    value: Source[K],
  ) =>
    onChange({
      ...data,
      fees: {
        ...data.fees,
        [key]: {
          ...data.fees[key],
          source: {
            ...data.fees[key].source,
            [field]: value,
          },
        },
      },
    });

  const setScreening = (
    key: keyof ProviderFormData["halalScreening"],
    value: string,
  ) =>
    onChange({
      ...data,
      halalScreening: { ...data.halalScreening, [key]: value },
    });

  const isLocked = provider.status !== "draft"; // slug locked once published/archived

  const formBody = (
    <div className="nwf">
      {/* ── Basics ── */}
      <section className="wz-card">
        <h2 className="wz-h">Basics</h2>
        <div className="g2">
          <div className="fld">
            <label className="lbl" htmlFor="pf-name">
              Name
            </label>
            <p className="hint">How visitors see it.</p>
            <input
              id="pf-name"
              name="name"
              className="inp"
              type="text"
              maxLength={80}
              value={data.name}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
          <div className="fld">
            <label className="lbl" htmlFor="pf-type">
              Type
            </label>
            <select
              id="pf-type"
              name="type"
              className="sel"
              value={data.type}
              disabled={disabled}
              onChange={(e) => set("type", e.target.value)}
            >
              <option value="">Choose</option>
              {PROVIDER_TYPES.map(([k, t]) => (
                <option key={k + "_type"} value={k}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        {isLocked ? (
          <div className="fld">
            <span className="lbl">Slug</span>
            <p className="ro-v">
              <code>{provider.slug}</code>
              <span className="muted"> · Can't be changed once published.</span>
            </p>
          </div>
        ) : (
          <div className="fld">
            <label className="lbl" htmlFor="pf-slug">
              Slug
            </label>
            <p className="hint">
              Used in links. You can change it while this is a draft.
            </p>
            <input
              id="pf-slug"
              name="slug"
              className="inp"
              type="text"
              maxLength={60}
              placeholder="provider-name"
              value={data.slug}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => set("slug", e.target.value.toLowerCase())}
            />
          </div>
        )}
        <div className="g2">
          <div className="fld">
            <label className="lbl" htmlFor="pf-disc">
              Disclosure link{" "}
              {provider.status === "draft" && (
                <span className="opt">(optional)</span>
              )}
            </label>
            <p className="hint">The provider's own disclosures page.</p>
            <input
              id="pf-disc"
              name="disclosureUrl"
              className="inp"
              type="url"
              inputMode="url"
              placeholder="https://"
              value={data.disclosureUrl}
              autoComplete="off"
              disabled={disabled}
              onChange={(e) => set("disclosureUrl", e.target.value)}
            />
          </div>
          <div className="fld">
            <label className="lbl" htmlFor="pf-rev">
              Last reviewed{" "}
              {provider.status === "draft" && (
                <span className="opt">(optional)</span>
              )}
            </label>
            <p className="hint">When someone last checked this provider.</p>
            <input
              id="pf-rev"
              name="lastReviewedAt"
              className="inp"
              type="date"
              value={data.lastReviewedAt}
              disabled={disabled}
              onChange={(e) => set("lastReviewedAt", e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* ── Where it operates ── */}
      <section className="wz-card">
        <h2 className="wz-h">Where it operates</h2>
        <div className="fld">
          <span className="lbl" id="pf-cl">
            Supported countries
          </span>
          <p className="hint" style={{ margin: "0 0 8px" }}>
            Only countries already added are listed.
          </p>
          <div className="cgrid" role="group" aria-labelledby="pf-cl">
            {availableCountries.map(({ code, name }) => (
              <label key={code + "_country"} className="cgi">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={data.countries.includes(code)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...data.countries, code]
                      : data.countries.filter((c) => c !== code);
                    set("countries", next);
                  }}
                />
                <span>{name}</span>
                <small>{code}</small>
              </label>
            ))}
          </div>
        </div>
        <div className="g2">
          <div className="fld">
            <label className="lbl" htmlFor="pf-markets">
              Markets <span className="opt">(optional)</span>
            </label>
            <p className="hint">Exchanges it can trade on.</p>
            <TagInput
              id="pf-markets"
              value={data.markets}
              onChange={(v) => set("markets", v)}
              suggestions={MARKET_SUGGESTIONS}
              disabled={disabled}
            />
          </div>
          <div className="fld">
            <label className="lbl" htmlFor="pf-assets">
              Asset types <span className="opt">(optional)</span>
            </label>
            <p className="hint">What a customer can hold.</p>
            <TagInput
              id="pf-assets"
              value={data.assetTypes}
              onChange={(v) => set("assetTypes", v)}
              suggestions={ASSET_SUGGESTIONS}
              disabled={disabled}
            />
          </div>
        </div>
      </section>

      {/* ── Shariah-screening ── */}
      <section className="wz-card">
        <h2 className="wz-h">Shariah-screening information</h2>
        <p className="hint" style={{ marginTop: "0" }}>
          Record what the provider says it does. Results say "provides
          Shariah-screening information", never "is halal".
        </p>
        <div className="fld">
          <span className="lbl" id="pf-sl">
            Does it provide screening information?
          </span>
          <div
            className="seg"
            role="radiogroup"
            aria-labelledby="pf-sl"
            style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
          >
            {(
              [
                ["yes", "Yes", "It says how it screens holdings"],
                ["no", "No", "It gives none"],
              ] as const
            ).map(([v, label, desc]) => (
              <label key={`${v}_screening`} className="sevo">
                <input
                  type="radio"
                  className="vh"
                  name="pf-sup"
                  value={v}
                  checked={data.halalScreening.supported === v}
                  disabled={disabled}
                  onChange={() => setScreening("supported", v)}
                />
                <b>{label}</b>
                <span>{desc}</span>
              </label>
            ))}
          </div>
        </div>
        {data.halalScreening.supported === "yes" && (
          <>
            <div className="fld">
              <label className="lbl" htmlFor="pf-meth">
                Methodology <span className="opt">(optional)</span>
              </label>
              <p className="hint">
                In the provider's words, briefly. Shown in results.
              </p>
              <textarea
                id="pf-meth"
                name="screeningMethodology"
                className="ta"
                rows={3}
                maxLength={300}
                value={data.halalScreening.methodology}
                disabled={disabled}
                onChange={(e) => setScreening("methodology", e.target.value)}
              />
              <span className="cnt">
                {data.halalScreening.methodology.length}/300
              </span>
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="pf-src">
                Source link{" "}
                {provider.status === "draft" && (
                  <span className="opt">(optional)</span>
                )}
              </label>
              <p className="hint">Where the provider states this.</p>
              <input
                id="pf-src"
                name="screeningSourceUrl"
                className="inp"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={data.halalScreening.sourceUrl}
                autoComplete="off"
                disabled={disabled}
                onChange={(e) => setScreening("sourceUrl", e.target.value)}
              />
            </div>
            <div className="fld">
              <label className="lbl" htmlFor="pf-notes">
                Sahihfolio editorial note{" "}
                <span className="opt">(optional)</span>
              </label>
              <p className="hint">
                Our own comment, kept apart from the provider's claim. Internal
                until published.
              </p>
              <textarea
                id="pf-notes"
                name="screeningNotes"
                className="ta"
                rows={3}
                maxLength={1000}
                value={data.halalScreening.notes}
                disabled={disabled}
                onChange={(e) => setScreening("notes", e.target.value)}
              />
              <span className="cnt">
                {data.halalScreening.notes.length}/1000
              </span>
            </div>
          </>
        )}
      </section>

      {/* ── Fees ── */}
      <section className="wz-card">
        <h2 className="wz-h">Fees</h2>
        <p className="hint" style={{ marginTop: "0" }}>
          As the provider states them. All optional.
        </p>
        {FEE_FIELDS.map(([key, label, placeholder]) => (
          <fieldset key={key + "_fee"} className="srcf">
            <legend>{label}</legend>
            <div className="flow">
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-label-${key}`}>
                  Label
                </label>
                <input
                  id={`pf-fee-label-${key}`}
                  className="inp"
                  type="text"
                  maxLength={130}
                  placeholder={label}
                  value={data.fees[key].label}
                  autoComplete="off"
                  disabled
                  readOnly
                  onChange={(e) => setFee(key, "label", e.target.value)}
                />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-value-${key}`}>
                  Value
                </label>
                <input
                  id={`pf-fee-value-${key}`}
                  className="inp"
                  type="text"
                  maxLength={130}
                  placeholder={placeholder}
                  value={data.fees[key].value}
                  autoComplete="off"
                  disabled={disabled}
                  onChange={(e) => setFee(key, "value", e.target.value)}
                />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-currency-${key}`}>
                  Currency
                </label>
                <input
                  id={`pf-fee-currency-${key}`}
                  className="inp"
                  type="text"
                  maxLength={3}
                  placeholder="e.g. USD"
                  value={data.fees[key].currency}
                  autoComplete="off"
                  disabled={disabled}
                  onChange={(e) =>
                    setFee(key, "currency", e.target.value.toUpperCase())
                  }
                />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-frequency-${key}`}>
                  Frequency
                </label>
                <select
                  id={`pf-fee-frequency-${key}`}
                  className="sel"
                  value={data.fees[key].frequency}
                  disabled={disabled}
                  onChange={(e) =>
                    setFee(
                      key,
                      "frequency",
                      e.target.value as FeeValue["frequency"],
                    )
                  }
                >
                  <option value="per_trade">Per trade</option>
                  <option value="per_year">Per year</option>
                  <option value="per_month">Per month</option>
                  <option value="one_time">One time</option>
                  <option value="variable">Variable</option>
                </select>
              </div>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-condition-${key}`}>
                  Conditions
                </label>
                <input
                  id={`pf-fee-condition-${key}`}
                  className="inp"
                  type="text"
                  maxLength={130}
                  placeholder="e.g. Waived for balances over 10,000"
                  value={data.fees[key].conditions}
                  autoComplete="off"
                  disabled={disabled}
                  onChange={(e) => setFee(key, "conditions", e.target.value)}
                />
              </div>
            </div>
            <div className="g2" style={{ marginTop: "12px" }}>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-source-label-${key}`}>
                  Source name <span className="opt">(optional)</span>
                </label>
                <input
                  id={`pf-fee-source-label-${key}`}
                  className="inp"
                  type="text"
                  maxLength={90}
                  placeholder="e.g. Provider fee schedule"
                  value={data.fees[key].source?.label ?? ""}
                  autoComplete="off"
                  disabled={disabled}
                  onChange={(e) => setFeeSource(key, "label", e.target.value)}
                />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-source-url-${key}`}>
                  Source link <span className="opt">(optional)</span>
                </label>
                <input
                  id={`pf-fee-source-url-${key}`}
                  className="inp"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={data.fees[key].source?.url ?? ""}
                  autoComplete="off"
                  disabled={disabled}
                  onChange={(e) => setFeeSource(key, "url", e.target.value)}
                />
              </div>
              <div className="fld">
                <label className="lbl" htmlFor={`pf-fee-source-type-${key}`}>
                  Source type <span className="opt">(optional)</span>
                </label>
                <select
                  id={`pf-fee-source-type-${key}`}
                  className="sel"
                  value={data.fees[key].source?.sourceType ?? "other"}
                  disabled={disabled}
                  onChange={(e) =>
                    setFeeSource(
                      key,
                      "sourceType",
                      e.target.value as SourceType,
                    )
                  }
                >
                  {SOURCE_TYPES.map((st) => (
                    <option key={`${key}_source_type_${st}`} value={st}>
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fld">
                <label
                  className="lbl"
                  htmlFor={`pf-fee-source-confidence-${key}`}
                >
                  Source confidence <span className="opt">(optional)</span>
                </label>
                <select
                  id={`pf-fee-source-confidence-${key}`}
                  className="sel"
                  value={data.fees[key].source?.confidence ?? ""}
                  disabled={disabled}
                  onChange={(e) =>
                    setFeeSource(
                      key,
                      "confidence",
                      (e.target.value || undefined) as
                        ConfidenceLevel | undefined,
                    )
                  }
                >
                  <option value="">Not set</option>
                  {CONFIDENCE_LEVELS.map((cl) => (
                    <option key={`${key}_source_confidence_${cl}`} value={cl}>
                      {cl.charAt(0).toUpperCase() + cl.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>
        ))}
      </section>

      {/* ── Account ── */}
      <section className="wz-card">
        <h2 className="wz-h">Account</h2>
        <div className="fld">
          <label className="lbl" htmlFor="pf-mininv">
            Minimum investment <span className="opt">(optional)</span>
          </label>
          <input
            id="pf-mininv"
            className="inp"
            type="text"
            maxLength={80}
            placeholder="e.g. 250 GBP"
            value={data.minimumInvestment}
            autoComplete="off"
            disabled={disabled}
            onChange={(e) => set("minimumInvestment", e.target.value)}
          />
        </div>
        <RepeatingList
          legend="Account requirements"
          hint="What a customer needs to open an account."
          placeholder="e.g. Proof of address"
          values={data.accountRequirements}
          onChange={(v) => set("accountRequirements", v)}
          disabled={disabled}
          addLabel="Add a requirement"
        />
      </section>

      {/* ── Pros and cons ── */}
      <section className="wz-card">
        <h2 className="wz-h">Pros and cons</h2>
        <p className="hint" style={{ marginTop: "0" }}>
          Sahihfolio's own editorial view, kept apart from the provider's
          claims.
        </p>
        <RepeatingList
          legend="Pros"
          hint="Short and factual."
          placeholder="e.g. Low minimum investment"
          values={data.pros}
          onChange={(v) => set("pros", v)}
          disabled={disabled}
          addLabel="Add a pro"
        />
        <RepeatingList
          legend="Cons"
          hint="Short and factual."
          placeholder="e.g. Fewer ETFs than larger brokers"
          values={data.cons}
          onChange={(v) => set("cons", v)}
          disabled={disabled}
          addLabel="Add a con"
        />
      </section>

      {/* ── Bottom buttons ── */}
      <div className="btn-row nwb">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || isBusy}
        >
          {isBusy ? busyLabel : submitLabel}
        </button>
        <Link href="/admin/providers" className="btn btn-ghost">
          {cancelLabel}
        </Link>
      </div>
    </div>
  );

  return (
    <form className="nwfw" noValidate onSubmit={onSubmit}>
      {disabled ? (
        <fieldset className="ro-fs" disabled>
          {formBody}
        </fieldset>
      ) : (
        formBody
      )}
    </form>
  );
}
