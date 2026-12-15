"use client";

import { useState, type FormEvent } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { submitReportUpdateRequest } from "src/lib/reports/actions";

const REASONS = [
  "A newer filing is available",
  "I think something is wrong",
  "Something is missing",
  "Other",
] as const;

const MAX_NOTE_LENGTH = 500;

export function RequestUpdateForm({ publicId }: { publicId: string }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const noteTooLong = note.length > MAX_NOTE_LENGTH;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const hasReason = reason.trim().length > 0;
    setReasonError(!hasReason);

    if (!hasReason || noteTooLong) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await submitReportUpdateRequest({ publicId, reason, note });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Unable to send request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="req-f" role="status">
        <p className="fmsg" style={{ color: "inherit" }}>
          <Check
            className="ic"
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Thanks — we received your update request and will review it.
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ marginTop: "12px" }}
          onClick={() => {
            setReason("");
            setNote("");
            setReasonError(false);
            setSubmitted(false);
          }}
        >
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form className="req-f" onSubmit={handleSubmit} noValidate>
      <div className="fld">
        <span className="lbl" id="p9-rl">
          Reason
        </span>
        <div className="chips " role="radiogroup" aria-labelledby="p9-rl">
          {REASONS.map((option) => (
            <label className="rchip" key={option}>
              <input
                type="radio"
                name="p9-reason"
                data-ur=""
                value={option}
                checked={reason === option}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError(false);
                }}
              />
              <span>
                <Check
                  className="ic"
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                {option}
              </span>
            </label>
          ))}
        </div>
        <p
          className="fmsg err"
          id="p9-re"
          data-se=""
          role="alert"
          hidden={!reasonError}
        >
          <TriangleAlert
            className="ic"
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Choose a reason so we know where to look.
        </p>
      </div>
      <div className="fld">
        <label className="lbl" htmlFor="p9-rn">
          What should we look at? <span className="opt">(optional)</span>
        </label>
        <textarea
          id="p9-rn"
          className="ta req-note "
          placeholder="For example, a link to a newer filing"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="cnt ">
          <span
            className="fmsg err"
            data-nm=""
            role="alert"
            style={{
              margin: 0,
            }}
            hidden={!noteTooLong}
          >
            <TriangleAlert
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            Keep it to 500 characters or fewer.
          </span>
          <span className="cn">
            {note.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
      </div>
      {submitError && (
        <p className="fmsg err" role="alert" style={{ marginTop: "12px" }}>
          <TriangleAlert
            className="ic"
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          {submitError}
        </p>
      )}
      <button
        type="submit"
        className="btn btn-primary"
        disabled={isSubmitting}
        style={{
          marginTop: "18px",
        }}
      >
        {isSubmitting ? "Sending..." : "Send request"}
      </button>
    </form>
  );
}
