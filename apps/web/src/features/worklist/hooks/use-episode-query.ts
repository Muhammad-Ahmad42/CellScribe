"use client";

import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";

import type { EpisodeKpi } from "../lib/episode-types";

const viewParser = parseAsStringLiteral(["table"] as const);

export function useEpisodeQuery(kpis: readonly EpisodeKpi[]) {
  const [asked, setKpi] = useQueryState("kpi", parseAsString);
  const [view, setView] = useQueryState("view", viewParser);
  const first = kpis[0]?.code ?? null;
  const known = kpis.some((kpi) => kpi.code === asked);
  const kpi = known && asked !== first ? asked : null;
  return {
    kpi,
    chosen: kpi ?? first ?? "",
    table: view === "table",
    chooseKpi: (code: string) => void setKpi(code === first ? null : code),
    chooseView: (next: string) =>
      void setView(next === "table" ? "table" : null),
  };
}
// D3's chart in the address (D3 §1, §7): ?kpi= for any KPI but the first, ?view=table for the table view.
