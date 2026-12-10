"use client";

import { useEffect, useState } from "react";

import { pluralTemplate } from "@/lib/format";
import type { PluralForms } from "@/lib/format";

import type { KpiDefinition } from "../schemas/start-reads-schema";

const SETTLE_MS = 600;

export function useKpiFilter(
  kpis: readonly KpiDefinition[],
  shownWords: PluralForms,
) {
  const [query, setQuery] = useState("");
  const [said, setSaid] = useState("");
  const wanted = query.trim().toLowerCase();
  const shown = kpis.filter((kpi) => kpi.name.toLowerCase().includes(wanted));
  const count = shown.length;
  useEffect(() => {
    if (!wanted) return;
    const timer = setTimeout(
      () => setSaid(pluralTemplate(shownWords, count)),
      SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [wanted, count, shownWords]);
  return { query, setQuery, shown, said };
}
// E2's "Find a KPI" (E2 §12): the catalogue filtered by name, and "{count} KPIs shown" said once the person stops typing.
