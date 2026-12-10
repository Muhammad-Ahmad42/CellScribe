"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";

import {
  CELL_TABS,
  type CellPeriod,
  type CellTab,
  type CellView,
} from "../lib/cell-page-types";

const QUERY = {
  tab: parseAsStringLiteral(CELL_TABS.slice(1)),
  kpi: parseAsString,
  period: parseAsStringLiteral(["28", "90"] as const),
  view: parseAsStringLiteral(["hour", "table"] as const),
  day: parseAsString,
};

export type CellPageQueryState = {
  tab: string | null;
  kpi: string | null;
  period: CellPeriod;
  view: CellView;
  day: string | null;
  setTab: (tab: CellTab) => void;
  setKpi: (kpi: string) => void;
  setPeriod: (period: CellPeriod) => void;
  setView: (view: CellView) => void;
  setDay: (day: string | null) => void;
};

export function useCellPageQuery(): CellPageQueryState {
  const [query, set] = useQueryStates(QUERY);
  return {
    tab: query.tab,
    kpi: query.kpi,
    period: query.period ?? "14",
    view: query.view ?? "day",
    day: query.day,
    setTab: (tab) =>
      void set({ tab: tab === "overview" ? null : tab }, { history: "push" }),
    setKpi: (kpi) => void set({ kpi }),
    setPeriod: (period) =>
      void set({ period: period === "14" ? null : period }),
    setView: (view) =>
      void set({ view: view === "day" ? null : view, day: null }),
    setDay: (day) => void set({ day }),
  };
}
// D5's address (D5 §1, Q6): ?tab=, ?kpi=, ?period=, ?view= and ?day=, each left out at its default, as nuqs parsers.
