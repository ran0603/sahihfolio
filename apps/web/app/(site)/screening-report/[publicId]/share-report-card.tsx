"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { trackReportShare } from "src/lib/reports/actions";

export function CopyLinkButton({ publicId }: { publicId: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url =
      typeof window !== "undefined"
        ? window.location.href
        : `https://sahihfolio.com/screening-report/${publicId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      void trackReportShare({ publicId, channel: "copy_link" });
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      data-act="copy"
      onClick={handleCopy}
    >
      {copied ? (
        <Check className="ic" size={18} strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Copy className="ic" size={18} strokeWidth={1.5} aria-hidden="true" />
      )}{" "}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

export function ShareReportCard({
  publicId,
  companyName,
}: {
  publicId: string;
  companyName: string;
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharedSummary, setSharedSummary] = useState(false);

  const displayUrl = `sahihfolio.com/screening-report/${publicId}`;
  const fullUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://${displayUrl}`;
  const shareQuote = `I read a sourced Shariah-screening report for ${companyName} on Sahihfolio.`;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      void trackReportShare({ publicId, channel: "copy_link" });
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleShareSummary() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${companyName} Shariah-screening report`,
          text: shareQuote,
          url: fullUrl,
        });
        void trackReportShare({ publicId, channel: "share_summary" });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareQuote} ${fullUrl}`);
      setSharedSummary(true);
      setTimeout(() => setSharedSummary(false), 2000);
      void trackReportShare({ publicId, channel: "share_summary" });
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section data-m="share" className="card2 share">
      <h3>Share this report</h3>
      <label className="lbl" htmlFor="p9-lk">
        Link
      </label>
      <div className="row">
        <input
          id="p9-lk"
          className="inp share-lk"
          readOnly
          value={displayUrl}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          data-act="copy"
          style={{ height: "48px" }}
          onClick={handleCopyLink}
        >
          {copiedLink ? (
            <Check
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : (
            <Copy
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          )}{" "}
          {copiedLink ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="quote">“{shareQuote}”</div>
      <div className="btn-row">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          data-act="share-summary"
          onClick={handleShareSummary}
        >
          {sharedSummary ? (
            <Check
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : (
            <Share2
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          )}{" "}
          {sharedSummary ? "Copied summary" : "Share summary"}
        </button>
      </div>
      <p className="fine" style={{ margin: "12px 0 0" }}>
        This link points to the latest published version of this report.
      </p>
    </section>
  );
}
