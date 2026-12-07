"use client";

import { Copy, FileText, Info, Link2, Lock, Pen, Scale } from "lucide-react";
import Link from "next/link";
import "./disclosures.css";

export default function DisclosuresPage() {
  return (
    <>
      <div className="wrap" data-view="">
        <a className="crumb" href="#" data-act="home">
          <svg
            className="ic "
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
            <path d="m12 19-7-7 7-7"></path>
            <path d="M19 12H5"></path>
          </svg>{" "}
          Home
        </a>
        <section data-m="head" className="mt-head">
          <h1 tabIndex={-1}>Disclosures</h1>
          <p className="mt-sub">
            How Sahihfolio makes money, how we stay independent, and the legal
            notices that apply to everything on this site.
          </p>
          <dl className="mt-meta">
            <div>
              <dt>Version</dt>
              <dd>
                1.1 <span className="badge b-neutral">Current</span>
              </dd>
            </div>
            <div>
              <dt>Last reviewed</dt>
              <dd>1 Oct 2026 </dd>
            </div>
            <div>
              <dt>Next review due</dt>
              <dd>30 Dec 2026</dd>
            </div>
            <div>
              <dt>Applies to</dt>
              <dd>The whole site</dd>
            </div>
          </dl>
          <div className="mt-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              data-act="copy-sec"
              data-sec=""
            >
              <Copy className="1c" width={18} height={18} />{" "}
              Copy link
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              data-act="problem"
            >
              <Pen className="1c" width={18} height={18} />{" "}
              Report a concern
            </button>
          </div>
        </section>
        <div className="mt-grid">
          <aside className="mt-aside" aria-label="On this page">
            <section data-m="toc" className="">
              <div className="toc-box ">
                <button
                  type="button"
                  className="toc-t"
                  data-act="toc-toggle"
                  aria-expanded="false"
                  aria-controls="m1-toc"
                >
                  <span>
                    <small>On this page</small>At a glance
                  </span>
                  <svg
                    className="ic chev"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6"></path>
                  </svg>
                </button>
                <p className="toc-h" aria-hidden="true">
                  ON THIS PAGE
                </p>
                <ul className="toc" id="m1-toc">
                  <li>
                    <Link
                      href="#at-a-glance"
                      className="l"
                      data-act="goto"
                      data-t="at-a-glance"
                      aria-current="true"
                    >
                      At a glance
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#referrals"
                      className="l"
                      data-act="goto"
                      data-t="referrals"
                    >
                      Referral links
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#register"
                      className="l"
                      data-act="goto"
                      data-t="register"
                    >
                      Referral register
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#independence"
                      className="l"
                      data-act="goto"
                      data-t="independence"
                    >
                      Editorial independence
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#data"
                      className="l"
                      data-act="goto"
                      data-t="data"
                    >
                      Data and sources
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#legal"
                      className="l"
                      data-act="goto"
                      data-t="legal"
                    >
                      Legal notices
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#privacy"
                      className="l"
                      data-act="goto"
                      data-t="privacy"
                    >
                      Privacy and your data
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#changelog"
                      className="l"
                      data-act="goto"
                      data-t="changelog"
                    >
                      Version history
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="#concern"
                      className="l"
                      data-act="goto"
                      data-t="concern"
                    >
                      Report a concern
                    </Link>
                  </li>
                </ul>
              </div>
            </section>
          </aside>
          <div className="mt-main">
            <section data-m="notice" className="notices" hidden></section>
            <section
              data-m="glance"
              data-sec="at-a-glance"
              id="at-a-glance"
              className="card2"
            >
              <h2>
                At a glance
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="at-a-glance"
                  aria-label="Copy link to the section “At a glance”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <p>
                Sahihfolio is free to use. This page explains the commercial
                relationships behind it, the rules that keep our research
                independent, and what our content is and isn’t. If anything here
                is unclear or looks wrong, you can{" "}
                <a href="#" data-act="problem">
                  report a concern
                </a>
                .
              </p>
              <div className="pillars">
                <div className="pil">
                  <div className="tile">
                    <svg
                      className="ic "
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                    </svg>
                  </div>
                  <b>We earn from referrals</b>
                  <span>
                    Some provider links are referral links. We may be paid if
                    you open an account through one.
                  </span>
                </div>
                <div className="pil">
                  <div className="tile">
                    <Scale className="ic" width={20} height={20} />
                  </div>
                  <b>It doesn’t change the results</b>
                  <span>
                    Referrals never decide which options appear or in what
                    order.
                  </span>
                </div>
                <div className="pil">
                  <div className="tile">
                    <FileText className="ic" width={20} height={20} />
                  </div>
                  <b>Sources and dates</b>
                  <span>Every claim has a source and a review date.</span>
                </div>
                <div className="pil">
                  <div className="tile">
                    <Info className="ic" width={20} height={20} />
                  </div>
                  <b>Information, not advice</b>
                  <span>
                    Not investment, tax, legal, accounting or Shariah advice.
                  </span>
                </div>
                <div className="pil">
                  <div className="tile">
                    <Lock className="ic" width={20} height={20} />
                  </div>
                  <b>Minimal data</b>
                  <span>
                    No IDs or credentials. Email only if you save a result.
                  </span>
                </div>
              </div>
            </section>
            <section
              data-m="referrals"
              data-sec="referrals"
              id="referrals"
              className="card2"
            >
              <h2>
                Referral links
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="referrals"
                  aria-label="Copy link to the section “Referral links”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <p>
                Some provider links on Sahihfolio are referral links. If you
                open an account through one, the provider may pay us a
                commission. This is currently our only source of income from the
                finder.
              </p>
              <h3>How we label them</h3>
              <ul className="list">
                <li>
                  A “Referral link” label sits next to the link on every option
                  it applies to.
                </li>
                <li>A short note appears near the list of results.</li>
                <li>
                  Every referral relationship is on the{" "}
                  <a href="#" data-act="goto" data-t="register">
                    register below
                  </a>
                  , with the date it started.
                </li>
              </ul>
              <h3>What a referral doesn’t change</h3>
              <ul className="list">
                <li>Which options appear for your country and choices.</li>
                <li>The order they appear in, or what we say about them.</li>
                <li>
                  What a provider charges you. Check the provider’s own pricing
                  before you decide.
                </li>
              </ul>
              <h3>What happens when you click</h3>
              <ol className="flow f3">
                <li>
                  <b>You click</b>
                  <span>
                    We record that a provider link was opened, and which one. We
                    don’t record your answers with it.
                  </span>
                </li>
                <li>
                  <b>You go to the provider</b>
                  <span>
                    Their site, their terms and their privacy policy apply from
                    here.
                  </span>
                </li>
                <li>
                  <b>They may pay us</b>
                  <span>Only if you open an account through the link.</span>
                </li>
              </ol>
              <p className="note">
                <Info className="ic" width={16} height={16} />
                <span>
                  A provider or its affiliate network may set cookies to track
                  referrals. Read the provider’s own policy for details.
                </span>
              </p>
            </section>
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
                Every provider we list, and whether we have a commercial
                relationship with it. Updated 1 Oct 2026.
              </p>
              <label className="lbl" htmlFor="m1-g">
                Search providers
              </label>
              <div className="sbox">
                <svg
                  className="ic lead"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.3-4.3"></path>
                </svg>
                <input
                  id="m1-g"
                  className="inp gq"
                  type="search"
                  placeholder="For example, broker"
                  autoComplete="off"
                  value=""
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
                  aria-pressed="true"
                >
                  All
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  data-act="rel"
                  data-r="ref"
                  aria-pressed="false"
                >
                  Referral link
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  data-act="rel"
                  data-r="none"
                  aria-pressed="false"
                >
                  No relationship
                </button>
              </div>
              <p className="gl-c" role="status" aria-live="polite">
                5 providers
              </p>
              <ul className="reg" id="m1-gl">
                <li className="rg-i hd" aria-hidden="true">
                  <span className="c-n">Provider</span>
                  <span className="c-r">Relationship</span>
                  <span className="c-s">Since</span>
                  <span className="c-t">Status</span>
                  <span className="c-a"></span>
                </li>
                <li className="rg-i">
                  <div className="c-n rg-n">
                    <b>Example Broker</b>
                    <span>Broker</span>
                  </div>
                  <div className="c-r">
                    <span className="badge b-sand">
                      <svg
                        className="ic "
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                      </svg>
                      Referral link
                    </span>
                  </div>
                  <div className="c-s">
                    <span className="lab">Since </span>Jul 2026
                  </div>
                  <div className="c-t">
                    <span className="badge b-pos">Active</span>
                  </div>
                  <div className="c-a">
                    <button
                      type="button"
                      className="link-btn"
                      data-act="report-row"
                      data-p="Example Broker"
                    >
                      Report an issue
                      <span className="vh"> with Example Broker</span>
                    </button>
                  </div>
                </li>
                <li className="rg-i">
                  <div className="c-n rg-n">
                    <b>Demo Invest</b>
                    <span>Robo-advisor</span>
                  </div>
                  <div className="c-r">
                    <span className="badge b-sand">
                      <svg
                        className="ic "
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                      </svg>
                      Referral link
                    </span>
                  </div>
                  <div className="c-s">
                    <span className="lab">Since </span>Aug 2026
                  </div>
                  <div className="c-t">
                    <span className="badge b-pos">Active</span>
                  </div>
                  <div className="c-a">
                    <button
                      type="button"
                      className="link-btn"
                      data-act="report-row"
                      data-p="Demo Invest"
                    >
                      Report an issue
                      <span className="vh"> with Demo Invest</span>
                    </button>
                  </div>
                </li>
                <li className="rg-i">
                  <div className="c-n rg-n">
                    <b>Placeholder Robo</b>
                    <span>Robo-advisor</span>
                  </div>
                  <div className="c-r">
                    <span className="badge b-sand">
                      <svg
                        className="ic "
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                      </svg>
                      Referral link
                    </span>
                  </div>
                  <div className="c-s">
                    <span className="lab">Since </span>Jul 2026
                  </div>
                  <div className="c-t">
                    <span className="badge b-mist">Paused</span>
                  </div>
                  <div className="c-a">
                    <button
                      type="button"
                      className="link-btn"
                      data-act="report-row"
                      data-p="Placeholder Robo"
                    >
                      Report an issue
                      <span className="vh"> with Placeholder Robo</span>
                    </button>
                  </div>
                </li>
                <li className="rg-i">
                  <div className="c-n rg-n">
                    <b>Sample Capital</b>
                    <span>Managed portfolio</span>
                  </div>
                  <div className="c-r">
                    <span className="badge b-neutral">
                      No commercial relationship
                    </span>
                  </div>
                  <div className="c-s">
                    <span className="muted">Not applicable</span>
                  </div>
                  <div className="c-t">
                    <span className="badge b-pos">Active</span>
                  </div>
                  <div className="c-a">
                    <button
                      type="button"
                      className="link-btn"
                      data-act="report-row"
                      data-p="Sample Capital"
                    >
                      Report an issue
                      <span className="vh"> with Sample Capital</span>
                    </button>
                  </div>
                </li>
                <li className="rg-i">
                  <div className="c-n rg-n">
                    <b>Test ETF Co</b>
                    <span>ETF provider</span>
                  </div>
                  <div className="c-r">
                    <span className="badge b-neutral">
                      No commercial relationship
                    </span>
                  </div>
                  <div className="c-s">
                    <span className="muted">Not applicable</span>
                  </div>
                  <div className="c-t">
                    <span className="badge b-pos">Active</span>
                  </div>
                  <div className="c-a">
                    <button
                      type="button"
                      className="link-btn"
                      data-act="report-row"
                      data-p="Test ETF Co"
                    >
                      Report an issue
                      <span className="vh"> with Test ETF Co</span>
                    </button>
                  </div>
                </li>
              </ul>
            </section>
            <section
              data-m="independence"
              data-sec="independence"
              id="independence"
              className="card2"
            >
              <h2>
                Editorial independence
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="independence"
                  aria-label="Copy link to the section “Editorial independence”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <ul className="list">
                <li>
                  <b>No pay for placement.</b> Providers can’t pay to be
                  included, rated or featured, and we don’t publish sponsored
                  content.
                </li>
                <li>
                  <b>No preview.</b> Providers don’t see or approve their entry
                  before it is published. They can send us a correction with a
                  source.
                </li>
                <li>
                  <b>Facts and opinion are separate.</b> Our judgment appears
                  only in a box labelled “Sahihfolio editorial note”.
                </li>
                <li>
                  <b>Our own interests.</b> Team members may hold investments in
                  providers or securities we cover. We disclose any holding that
                  could reasonably influence our coverage.
                </li>
              </ul>
              <p>
                If we get something wrong, we correct it, publish a new version
                and say what changed. Read how in the{" "}
                <a href="#" data-act="methodology">
                  methodology
                </a>
                .
              </p>
            </section>
            <section data-m="data" data-sec="data" id="data" className="card2">
              <h2>
                Data and sources
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="data"
                  aria-label="Copy link to the section “Data and sources”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <p>
                Provider details, fees and screening information come from the
                provider’s own documents and public filings. Each one shows its
                source and the date a person last reviewed it.
              </p>
              <ul className="list">
                <li>
                  Fees, availability and products change often. Verify with the
                  provider before you act.
                </li>
                <li>Records older than 90 days are flagged “Needs review”.</li>
                <li>
                  We show our confidence in each source. Low-confidence
                  information is labelled.
                </li>
              </ul>
              <p>
                The full process is in the{" "}
                <a href="#" data-act="methodology">
                  methodology
                </a>
                .
              </p>
            </section>
            <section
              data-m="legal"
              data-sec="legal"
              id="legal"
              className="card2"
            >
              <h2>
                Legal notices
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="legal"
                  aria-label="Copy link to the section “Legal notices”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <p>
                Sahihfolio provides general educational information about
                halal-investing options. It does not provide personalized
                investment, tax, legal, accounting or Shariah advice.
              </p>
              <h3>Not advice</h3>
              <p>
                Nothing on this site is a recommendation to buy, sell or hold
                anything, or to open an account with a provider. Your
                circumstances are your own. Speak to a qualified adviser if you
                need advice.
              </p>
              <h3>Not a religious ruling</h3>
              <p>
                Screening information describes what a published methodology
                says. It isn’t a fatwa. If you need a ruling, ask a qualified
                scholar.
              </p>
              <h3>Accuracy and change</h3>
              <p>
                We work to keep information accurate, but we can’t guarantee it.
                Availability, fees and product details can change without
                notice. Verify directly with the provider before making a
                decision.
              </p>
              <h3>Other websites</h3>
              <p>
                We link to provider and source websites we don’t control. We
                aren’t responsible for their content, products or privacy
                practices.
              </p>
            </section>
            <section
              data-m="privacy"
              data-sec="privacy"
              id="privacy"
              className="card2"
            >
              <h2>
                Privacy and your data
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="privacy"
                  aria-label="Copy link to the section “Privacy and your data”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <ul className="list">
                <li>
                  We never ask for passport, national ID, bank or brokerage
                  details.
                </li>
                <li>
                  You can use the finder without giving an email address. We ask
                  only after you have results, and only if you want to save
                  them.
                </li>
                <li>
                  If you give an email address, we use it to send your saved
                  result and a checklist. Every email has an unsubscribe link.
                </li>
                <li>
                  We count events such as results viewed and provider links
                  opened, to see what is useful. We don’t use advertising
                  trackers.
                </li>
              </ul>
              <p className="note">
                <Info className="ic" width={16} height={16} />
                <span>
                  This is a summary. A full privacy policy will be linked here.
                </span>
              </p>
            </section>
            <section
              data-m="changelog"
              data-sec="changelog"
              id="changelog"
              className="card2"
            >
              <h2>
                Version history
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="changelog"
                  aria-label="Copy link to the section “Version history”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <p>
                Each version of this page is kept. The most recent is shown
                first.
              </p>
              <details className="ver" data-vd="v1.1" open>
                <summary>
                  <b>Version 1.1</b>
                  <span className="badge b-neutral">Viewing</span>
                  <span className="d">1 Oct 2026</span>
                </summary>
                <div className="vb">
                  <ul>
                    <li>
                      Added the referral register, with start dates and status.
                    </li>
                    <li>
                      Stated that providers can’t pay to be included, rated or
                      featured.
                    </li>
                    <li>Added a form for reporting a concern.</li>
                  </ul>
                </div>
              </details>
              <details className="ver" data-vd="v1.0">
                <summary>
                  <b>Version 1.0</b>
                  <span className="badge b-mist">Archived</span>
                  <span className="d">10 Apr 2026</span>
                </summary>
                <div className="vb">
                  <ul>
                    <li>First published.</li>
                  </ul>
                  <p style={{ margin: "10px 0 0", fontSize: "14px" }}>
                    <button
                      type="button"
                      className="link-btn"
                      data-act="to-ver"
                      data-v="v1.0"
                    >
                      View version 1.0
                    </button>
                  </p>
                </div>
              </details>
            </section>
            <section
              data-m="concern"
              data-sec="concern"
              id="concern"
              className="card2 fb"
            >
              <h2>
                Report a concern
                <button
                  type="button"
                  className="anc"
                  data-act="copy-sec"
                  data-sec="concern"
                  aria-label="Copy link to the section “Report a concern”"
                >
                  <Link2 className="ic" width={18} height={18} />
                </button>
              </h2>
              <p className="muted" style={{ marginBottom: "12px" }}>
                Tell us if information looks wrong, or if a commercial
                relationship isn’t disclosed. You don’t need to give your name.
              </p>
              <form className="fb-f" noValidate>
                <fieldset className="cf-set">
                  <legend className="lbl">What is it about?</legend>
                  <div className="cchips">
                    <label className="cchip">
                      <input
                        type="radio"
                        className="cf-cat"
                        name="m1-c"
                        value="inaccurate"
                        checked
                      />
                      <span>Something looks inaccurate</span>
                    </label>
                    <label className="cchip">
                      <input
                        type="radio"
                        className="cf-cat"
                        name="m1-c"
                        value="undisclosed"
                      />
                      <span>A relationship isn’t disclosed</span>
                    </label>
                    <label className="cchip">
                      <input
                        type="radio"
                        className="cf-cat"
                        name="m1-c"
                        value="other"
                      />
                      <span>Something else</span>
                    </label>
                  </div>
                </fieldset>
                <div className="fld" style={{ marginTop: "16px" }}>
                  <label className="lbl" htmlFor="m1-m">
                    What should we look at?
                  </label>
                  <textarea
                    id="m1-m"
                    className="ta cf-msg "
                    placeholder="For example, which provider and what looks wrong"
                  ></textarea>
                  <div className="cnt ">
                    <span
                      className="fmsg err"
                      id="m1-me"
                      role="alert"
                      style={{ margin: "0" }}
                      hidden
                    >
                      <svg
                        className="ic "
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
                        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path>
                        <path d="M12 9v4"></path>
                        <path d="M12 17h.01"></path>
                      </svg>
                      <span data-mt="">
                        Tell us what you’d like us to look at, in at least 10
                        characters.
                      </span>
                    </span>
                    <span className="cn">0/1000</span>
                  </div>
                </div>
                <div className="fld" style={{ marginTop: "12px" }}>
                  <label className="lbl" htmlFor="m1-e">
                    Email{" "}
                    <span className="muted">
                      (optional, only if you want a reply)
                    </span>
                  </label>
                  <input
                    id="m1-e"
                    className="inp cf-email "
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value=""
                  />
                </div>
                <div className="btn-row" style={{ marginTop: "16px" }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Send report
                  </button>
                </div>
              </form>
            </section>
            <section data-m="disc" className="disc">
              <Info className="ic" width={20} height={20} />
              <div>
                <b>Informational research, not a religious ruling</b>
                <p>
                  Sahihfolio provides general educational information. It does
                  not provide personalized investment, tax, legal, accounting or
                  Shariah advice. Availability, fees and screening results can
                  change; verify directly with the provider or a qualified
                  scholar before making a decision.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
