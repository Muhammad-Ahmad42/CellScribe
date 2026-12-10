"use client";

import { useEffect, useEffectEvent, useState } from "react";

import type { FilterName, FiltersWords } from "../lib/filters-words";
import { fillWords } from "../lib/format-figures";
import type { IgnoredFilter } from "../lib/worklist-page-types";
import type { IssueFiltersDraft } from "../schemas/issue-filters-schema";
import { useIssueFilters } from "./use-issue-filters";

const FILTER_NAMES: readonly FilterName[] = [
  "group",
  "band",
  "severity",
  "kpi",
  "cause",
];

function appliedText(draft: IssueFiltersDraft, words: FiltersWords) {
  const count =
    [draft.group, draft.kpi].filter(Boolean).length +
    draft.band.length +
    draft.severity.length +
    draft.cause.length;
  const { zero, one, other } = words.own.applied;
  return fillWords(count === 0 ? zero : count === 1 ? one : other, { count });
}

const toggled = <T>(held: readonly T[], value: T): T[] =>
  held.includes(value) ? held.filter((v) => v !== value) : [...held, value];

function useDropIgnored(
  ignored: readonly IgnoredFilter[],
  drop: (names: FilterName[]) => unknown,
) {
  const names: readonly string[] = ignored;
  const stale = FILTER_NAMES.filter((name) => names.includes(name));
  const key = stale.join(",");
  const dropNow = useEffectEvent(() => void drop(stale));
  useEffect(() => {
    if (key) dropNow();
  }, [key]);
}

export function useFilterChips(
  words: FiltersWords,
  ignored: readonly IgnoredFilter[],
) {
  const view = useIssueFilters();
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("");
  useDropIgnored(ignored, (names) => view.drop(names));
  const change = (patch: Partial<IssueFiltersDraft>) => {
    const next = { ...view.filters, ...patch };
    void view.apply(next);
    setSaid(appliedText(next, words));
  };
  const { filters } = view;
  return {
    filters,
    open,
    said,
    openDrawer: () => setOpen(true),
    close: () => setOpen(false),
    change,
    toggle: (name: "band" | "cause", value: string) =>
      change({ [name]: toggled(filters[name], value) }),
    toggleSeverity: (value: IssueFiltersDraft["severity"][number]) =>
      change({ severity: toggled(filters.severity, value) }),
    apply: (draft: IssueFiltersDraft) => {
      setOpen(false);
      void view.apply(draft);
      setSaid(appliedText(draft, words));
    },
  };
}
// O15's state (O15 §7, §8): the filters in the address, each dropdown's change, the drawer's apply and open, and unknown values dropped.
