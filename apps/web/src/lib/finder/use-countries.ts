"use client";

import { useEffect, useState } from "react";

export interface CountryItem {
  k: string;
  n: string;
  c: string;
  rev: string;
  days: number;
}

interface ApiCountry {
  code: string;
  name: string;
  currency: string;
  lastReviewedAt: string | null;
}

function formatReviewed(iso: string | null): { rev: string; days: number } {
  if (!iso) return { rev: "—", days: 0 };
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { rev: "—", days: 0 };
  const rev = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const days = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)),
  );
  return { rev, days };
}

export function useCountries() {
  const [countries, setCountries] = useState<Record<string, CountryItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/countries");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { countries?: ApiCountry[] };
        if (cancelled) return;
        const map: Record<string, CountryItem> = {};
        for (const row of data.countries ?? []) {
          const { rev, days } = formatReviewed(row.lastReviewedAt);
          map[row.code] = {
            k: row.code,
            n: row.name,
            c: row.currency,
            rev,
            days,
          };
        }
        setCountries(map);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { countries, loading, error };
}
