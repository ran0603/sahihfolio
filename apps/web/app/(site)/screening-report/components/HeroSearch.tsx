"use client";

import { useState } from "react";
import { Check, Info, Search } from "lucide-react";

const SECURITY_TYPES = [
  { value: "all", label: "All" },
  { value: "stock", label: "Stocks" },
  { value: "etf", label: "ETFs" },
  { value: "reit", label: "REITs" },
] as const;

const SAMPLE_TICKERS = ["EXMP", "DEMO", "TEST"] as const;

export function HeroSearch() {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  return (
    <div className="hero-card">
      <section data-m="hero" className="">
        <h1 tabIndex={-1}>
          Shariah-screening information for one stock or ETF
        </h1>
        <p className="sr-sub">
          Search a ticker, company or fund name to see what a screening
          methodology checks, which data supports it, and when it was last
          reviewed. It is informational research, not a religious ruling.
        </p>
        <form
          className="qform"
          role="search"
          noValidate
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="lbl" htmlFor="s9-q">
            Search by ticker, name or ISIN
          </label>
          <div className="sbox">
            <Search
              className="ic lead"
              size={20}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="s9-q"
              className="inp qinput "
              type="search"
              placeholder="Try EXMP or Example Corp"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-describedby="s9-h"
              aria-controls="s9-p"
            />
          </div>
          <div className="seg-row">
            <span className="seg-l" id="s9-tl">
              Type
            </span>
            <div className="chips" role="radiogroup" aria-labelledby="s9-tl">
              {SECURITY_TYPES.map((type) => (
                <label key={type.value} className="rchip">
                  <input
                    type="radio"
                    name="s9-type"
                    data-t={type.value}
                    value={type.value}
                    checked={selectedType === type.value}
                    onChange={() => setSelectedType(type.value)}
                  />
                  <span>
                    <Check
                      className="ic"
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    {type.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <p className="hint" id="s9-h">
            <Info
              className="ic"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>
              We only list securities with a published report or a stated
              status. Not finding one here says nothing about whether it meets
              any criteria.
            </span>
          </p>
        </form>
      </section>
      <section id="s9-pn" aria-live="off" data-m="panel" className="qpanel">
        <div className="chip-row">
          <span>Sample reports:</span>
          {SAMPLE_TICKERS.map((ticker) => (
            <button
              key={ticker}
              type="button"
              className="chip"
              data-act="fill"
              data-v={ticker}
              onClick={() => setQuery(ticker)}
            >
              {ticker}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
