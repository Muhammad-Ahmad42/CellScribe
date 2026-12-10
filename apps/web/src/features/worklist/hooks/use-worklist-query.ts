"use client";

import { pathsV1WorkspacesWsWorklistGetParametersQuerySortValues as sortValues } from "@cellscribe/contracts";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useState } from "react";

import type { WorklistQuery } from "../lib/worklist-page-types";
import { DEFAULT_SORT } from "../lib/worklist-sort";
import { PAGE_SIZE } from "../store/worklist-page-store";
import { useIssueFilters } from "./use-issue-filters";

const pageParsers = {
  day: parseAsString,
  sort: parseAsStringLiteral(sortValues).withDefault(DEFAULT_SORT),
  q: parseAsString,
  signature: parseAsString,
};

export function useWorklistQuery() {
  const [own, setOwn] = useQueryStates(pageParsers);
  const filters = useIssueFilters();
  const base = {
    day: own.day,
    sort: own.sort,
    q: own.q,
    signature: own.signature,
    group: filters.filters.group || null,
    band: filters.filters.band,
    severity: filters.filters.severity,
    kpi: filters.filters.kpi || null,
    cause: filters.filters.cause,
    limit: PAGE_SIZE,
  };
  const baseKey = JSON.stringify(base);
  const [cursor, setCursor] = useState<{ key: string; at: string | null }>({
    key: baseKey,
    at: null,
  });
  const at = cursor.key === baseKey ? cursor.at : null;
  const query: WorklistQuery = { ...base, cursor: at };
  return {
    query,
    filters,
    setDay: (day: string | null) => void setOwn({ day }),
    setSort: (sort: WorklistQuery["sort"]) => void setOwn({ sort }),
    setSearch: (q: string) =>
      void setOwn({ q: q.trim() || null }, { history: "replace" }),
    clearSignature: () => void setOwn({ signature: null }),
    goTo: (next: string | null) => setCursor({ key: baseKey, at: next }),
    clearAll: () => {
      void setOwn({ q: null, signature: null });
      void filters.drop(["group", "band", "severity", "kpi", "cause"]);
    },
  };
}

export type WorklistQueryView = ReturnType<typeof useWorklistQuery>;
// D2's address (D2 §1, §7): day, sort, search and signature beside O15's filters; the page cursor held here and reset by any change.
