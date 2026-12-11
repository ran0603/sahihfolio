"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";

export function RequestSecurityForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agreeEmail, setAgreeEmail] = useState(false);

  return (
    <section id="request-report" data-m="request" className="card2">
      <h3>Don’t see a security?</h3>
      <p>
        Ask us to prioritize a report. We publish a small number of fully
        sourced reports, so we can’t promise a date.
      </p>

      <form className="req-f" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="fld">
          <label className="lbl" htmlFor="s9-rn">
            Ticker, name or ISIN
          </label>
          <input
            id="s9-rn"
            className="inp req-name "
            type="text"
            placeholder="e.g. ACME or Acme Widgets"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <p className="fmsg err" id="s9-rne" data-se="" role="alert" hidden>
            <TriangleAlert
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            Enter the ticker, name or ISIN of the security.
          </p>
        </div>
        <div className="fld">
          <label className="lbl" htmlFor="s9-re">
            Email <span className="opt">(optional)</span>
          </label>
          <input
            id="s9-re"
            className="inp req-em "
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <p className="fmsg err" data-se="" role="alert" hidden>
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
              className="rin req-cb"
              type="checkbox"
              checked={agreeEmail}
              onChange={(e) => setAgreeEmail(e.target.checked)}
            />
            <span>
              Email me once when this report is published. I can unsubscribe at
              any time.
            </span>
          </label>
          <p className="fmsg err" data-se="" role="alert" hidden>
            <TriangleAlert
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            Confirm that you agree to receive the email, or clear the email
            field.
          </p>
        </div>
        <button
          type="submit"
          className="btn btn-primary"
          style={{ marginTop: "20px" }}
        >
          Request this report
        </button>
        <p className="fine" style={{ margin: "12px 0 0" }}>
          We store the request and, if you add it, your email. No account
          needed.
        </p>
      </form>
    </section>
  );
}
