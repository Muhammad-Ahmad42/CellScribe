import * as z from "@/lib/zod";

import { type PartWords, wordsOf } from "./worklist-words";

const LISTS = ["groups", "bands", "kpis", "causes"] as const;
const FILTERS = [
  "group",
  "band",
  "severity",
  "kpi",
  "cause",
  "period",
] as const;

export const filtersSchema = z.object({
  groupKinds: wordsOf(["region", "cluster", "vendor", "custom"]),
  periods: wordsOf(["7d", "14d", "28d"]),
  failed: wordsOf(LISTS),
  none: wordsOf(LISTS),
  chip: wordsOf(FILTERS),
  filterWord: wordsOf(FILTERS),
  applied: z.object({ zero: z.string(), one: z.string(), other: z.string() }),
  ...wordsOf([
    "title",
    "any",
    "lineWorklist",
    "lineNetwork",
    "close",
    "group",
    "allGroups",
    "band",
    "severity",
    "kpi",
    "anyKpi",
    "kpiOption",
    "cause",
    "period",
    "periodHelp",
    "clearAll",
    "cancel",
    "apply",
    "retry",
    "chipText",
    "more",
    "change",
    "remove",
    "addFilter",
    "unknown",
    "openFailed",
  ]).shape,
});

export type FilterName = (typeof FILTERS)[number];
export type FilterList = (typeof LISTS)[number];
export type FiltersOwnWords = z.infer<typeof filtersSchema>;
export type FiltersWords = PartWords<FiltersOwnWords>;
// The Zod shape of O15's own words (O15 §4, §8): the drawer, its fields and lists' states, and the chips in the opener's toolbar.
