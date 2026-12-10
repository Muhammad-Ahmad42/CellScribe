import type { IssueFiltersDraft } from "../schemas/issue-filters-schema";
import { fillWords } from "./format-figures";
import type { FilterName, FiltersOwnWords } from "./filters-words";
import type { SharedWords } from "./worklist-words";

export type FilterPage = "worklist" | "network";

export type FilterLabels = {
  group: (id: string) => string | null;
  kpi: (code: string) => string | null;
  cause: (code: string) => string | null;
};

export type FilterChip = {
  name: FilterName;
  text: string;
  changeLabel: string;
  removeLabel: string;
  full: string;
};

function shortList(values: readonly string[], words: FiltersOwnWords) {
  const [first = "", second = "", ...rest] = values;
  if (!rest.length) return values.join(", ");
  return fillWords(words.more, { first, second, n: rest.length });
}

function valuesOf(
  name: FilterName,
  filters: IssueFiltersDraft,
  labels: FilterLabels,
  words: { own: FiltersOwnWords; shared: SharedWords },
): string[] {
  const named = (label: string | null, raw: string) => label ?? raw;
  switch (name) {
    case "group":
      return filters.group
        ? [named(labels.group(filters.group), filters.group)]
        : [];
    case "kpi":
      return filters.kpi ? [named(labels.kpi(filters.kpi), filters.kpi)] : [];
    case "cause":
      return filters.cause.map((code) => named(labels.cause(code), code));
    case "severity":
      return filters.severity.map((value) => words.shared.severity[value]);
    case "band":
      return filters.band;
    default:
      return filters.period === "14d"
        ? []
        : [words.own.periods[filters.period]];
  }
}

const ORDER: readonly FilterName[] = [
  "group",
  "band",
  "severity",
  "kpi",
  "cause",
  "period",
];

export function filterChips(
  filters: IssueFiltersDraft,
  page: FilterPage,
  labels: FilterLabels,
  words: { own: FiltersOwnWords; shared: SharedWords },
): FilterChip[] {
  const { own } = words;
  const shown = ORDER.filter((name) =>
    page === "worklist" ? name !== "period" : name !== "group",
  );
  return shown.flatMap((name) => {
    const values = valuesOf(name, filters, labels, words);
    if (!values.length) return [];
    const list = shortList(values, own);
    const filter = own.filterWord[name];
    return [
      {
        name,
        text: fillWords(own.chipText, { filter: own.chip[name], values: list }),
        changeLabel: fillWords(own.change, { filter, values: list }),
        removeLabel: fillWords(own.remove, { filter }),
        full: values.join(", "),
      },
    ];
  });
}

export const fieldsFor = (page: FilterPage): readonly FilterName[] =>
  ORDER.filter((name) =>
    page === "worklist" ? name !== "period" : name !== "group",
  );
// O15's chips (O15 §4.1): one per active filter in the set order, its values named, three or more shortened, with its two labels.
