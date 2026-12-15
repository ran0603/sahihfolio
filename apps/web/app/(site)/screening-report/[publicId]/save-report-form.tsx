"use client";

import { useState, type FormEvent } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { saveReportByEmail } from "src/lib/reports/actions";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SaveReportForm({
  publicId,
  companyName,
}: {
  publicId: string;
  companyName: string;
}) {
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const isEmailValid = EMAIL_REGEX.test(email.trim());
    setEmailError(!isEmailValid);
    setAgreeError(!agreed);

    if (!isEmailValid || !agreed) {
      return;
    }

    setIsSubmitting(true);
    try {
      void companyName;
      await saveReportByEmail({ publicId, email });
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="save-form" role="status">
        <p className="fmsg" style={{ color: "inherit" }}>
          <Check
            className="ic"
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          We’ve sent a link to {email.trim()}.
        </p>
        <button
          type="button"
          className="btn btn-secondary full"
          style={{ marginTop: "12px" }}
          onClick={() => {
            setEmail("");
            setAgreed(false);
            setEmailError(false);
            setAgreeError(false);
            setSubmitted(false);
          }}
        >
          Send to another email
        </button>
      </div>
    );
  }

  return (
    <form className="save-form" onSubmit={handleSubmit} noValidate>
      <label className="lbl" htmlFor="p9-em">
        Email address
      </label>
      <input
        id="p9-em"
        className="inp save-em "
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (emailError) setEmailError(false);
        }}
      />
      <p className="fmsg err" data-se="" role="alert" hidden={!emailError}>
        <TriangleAlert
          className="ic"
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
        />
        Enter a valid email address, for example you@example.com.
      </p>
      <label className="chk ">
        <input
          className="rin save-cb"
          type="checkbox"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked);
            if (agreeError) setAgreeError(false);
          }}
        />
        <span>
          I agree to receive this email from Sahihfolio. I can unsubscribe at
          any time.
        </span>
      </label>
      <p className="fmsg err" data-se="" role="alert" hidden={!agreeError}>
        <TriangleAlert
          className="ic"
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
        />
        Confirm that you agree to receive the email to continue.
      </p>
      <button
        type="submit"
        className="btn btn-primary full"
        disabled={isSubmitting}
        style={{ marginTop: "16px" }}
      >
        {isSubmitting ? "Sending..." : "Email me this report"}
      </button>
    </form>
  );
}
