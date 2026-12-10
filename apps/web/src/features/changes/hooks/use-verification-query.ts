"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";

import type { VerificationView } from "../lib/verification-types";

const QUERY = {
  verification: parseAsString,
  kpi: parseAsString,
  view: parseAsStringLiteral(["table"] as const),
};

export type VerificationQuery = {
  verification: string | null;
  kpi: string | null;
  view: VerificationView;
  setVerification: (id: string | null) => void;
  setKpi: (code: string, fallback: string | null) => void;
  setView: (view: VerificationView) => void;
};

export function useVerificationQuery(): VerificationQuery {
  const [query, set] = useQueryStates(QUERY);
  return {
    verification: query.verification,
    kpi: query.kpi,
    view: query.view ?? "chart",
    setVerification: (id) =>
      void set({ verification: id }, { history: "push" }),
    setKpi: (code, fallback) =>
      void set({ kpi: code === fallback ? null : code }),
    setView: (view) => void set({ view: view === "chart" ? null : view }),
  };
}
// D10's address (D10 §1): ?verification= for an earlier verdict, ?kpi= (left out for the KPI it should improve), ?view=table.
