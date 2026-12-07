"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  correctionSchema,
  CORRECTION_CATEGORIES,
  MESSAGE_MAX,
  type CorrectionCategory,
} from "@sahihfolio/shared";

const CATEGORY_LABELS: Record<CorrectionCategory, string> = {
  inaccurate: "Something looks inaccurate",
  undisclosed: "A relationship isn’t disclosed",
  other: "Something else",
};

type Status = "idle" | "submitting" | "success" | "error";
type Errors = { message?: string; email?: string };

export function CorrectionForm({ idPrefix = "m1" }: { idPrefix?: string }) {
  const uid = useId();
  const msgRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<CorrectionCategory>("inaccurate");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState("");

  const msgId = `${idPrefix}-m`;
  const msgErrId = `${idPrefix}-me`;
  const emailId = `${idPrefix}-e`;
  const emailErrId = `${idPrefix}-ee`;

  useEffect(() => {
    function onReportProvider(e: Event) {
      const name = (e as CustomEvent<string>).detail;
      if (!name) return;
      setStatus("idle");
      setMessage((prev) => (prev.trim() ? prev : `Provider: ${name}\n`));
      requestAnimationFrame(() => msgRef.current?.focus());
    }
    window.addEventListener("sahihfolio:report-provider", onReportProvider);
    return () =>
      window.removeEventListener(
        "sahihfolio:report-provider",
        onReportProvider,
      );
  }, []);

  function validate(): Errors {
    const result = correctionSchema.safeParse({
      category,
      message,
      email,
      website,
    });
    if (result.success) return {};
    const out: Errors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (key === "message" && !out.message) out.message = issue.message;
      if (key === "email" && !out.email) out.email = issue.message;
    }
    return out;
  }

  function reset() {
    setCategory("inaccurate");
    setMessage("");
    setEmail("");
    setWebsite("");
    setErrors({});
    setServerError("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "submitting") return;

    const found = validate();
    setErrors(found);
    if (found.message) return msgRef.current?.focus();
    if (found.email) return emailRef.current?.focus();

    setStatus("submitting");
    setServerError("");

    try {
      const res = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message,
          email,
          website,
          pageUrl: window.location.pathname,
        }),
      });

      if (res.status === 429) {
        throw new Error(
          "Too many reports. Please try again in a little while.",
        );
      }
      if (!res.ok) {
        throw new Error("We couldn’t send your report. Please try again.");
      }

      setStatus("success");
      reset();
    } catch (err) {
      setStatus("error");
      setServerError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    }
  }

  if (status === "success") {
    return (
      <div role="status" className="fb-f">
        <p>Thank you. We’ve received your report and will review it.</p>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setStatus("idle")}
        >
          Send another report
        </button>
      </div>
    );
  }

  return (
    <form className="fb-f" noValidate onSubmit={handleSubmit}>
      <fieldset className="cf-set">
        <legend className="lbl">What is it about?</legend>
        <div className="cchips">
          {CORRECTION_CATEGORIES.map((value) => (
            <label className="cchip" key={value}>
              <input
                type="radio"
                className="cf-cat"
                name={`${idPrefix}-c`}
                value={value}
                checked={category === value}
                onChange={() => setCategory(value)}
              />
              <span>{CATEGORY_LABELS[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="fld" style={{ marginTop: "16px" }}>
        <label className="lbl" htmlFor={msgId}>
          What should we look at?
        </label>
        <textarea
          id={msgId}
          ref={msgRef}
          className="ta cf-msg"
          placeholder="For example, which provider and what looks wrong"
          value={message}
          maxLength={MESSAGE_MAX}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? msgErrId : undefined}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message)
              setErrors((p) => ({ ...p, message: undefined }));
          }}
        />
        <div className="cnt">
          <span
            className="fmsg err"
            id={msgErrId}
            role="alert"
            style={{ margin: 0 }}
            hidden={!errors.message}
          >
            <svg
              className="ic"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
            <span data-mt="">{errors.message}</span>
          </span>
          <span className="cn">
            {message.length}/{MESSAGE_MAX}
          </span>
        </div>
      </div>

      <div className="fld" style={{ marginTop: "12px" }}>
        <label className="lbl" htmlFor={emailId}>
          Email{" "}
          <span className="muted">(optional, only if you want a reply)</span>
        </label>
        <input
          id={emailId}
          ref={emailRef}
          className="inp cf-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? emailErrId : undefined}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
          }}
        />
        <span
          className="fmsg err"
          id={emailErrId}
          role="alert"
          hidden={!errors.email}
        >
          {errors.email}
        </span>
      </div>

      {/* Honeypot: hidden from people and assistive tech */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
        <label htmlFor={`${uid}-w`}>Website</label>
        <input
          id={`${uid}-w`}
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {status === "error" && (
        <p className="fmsg err" role="alert" style={{ marginTop: 12 }}>
          {serverError}
        </p>
      )}

      <div className="btn-row" style={{ marginTop: "16px" }}>
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={status === "submitting"}
        >
          {status === "submitting" ? "Sending…" : "Send report"}
        </button>
      </div>
    </form>
  );
}
