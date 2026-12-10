import { fillTemplate, formatShortDay, pluralTemplate } from "@/lib/format";
import type { PluralForms } from "@/lib/format";

import type { RunListItem } from "../schemas/run-list-schema";

type LabelWords = {
  crumb: string;
  crumbAdHoc: string;
  crumbVerification: string;
};

type ScopeWords = {
  allCells: string;
  allKpis: string;
  separator: string;
  cells: PluralForms;
  kpis: PluralForms;
};

type Scoped = {
  cells: "all" | "group" | "list";
  group_name: string | null;
  cell_count: number;
  kpi_count: number | null;
};

const TEMPLATE = {
  daily: "crumb",
  ad_hoc: "crumbAdHoc",
  verification: "crumbVerification",
} as const;

export function runLabel(
  run: Pick<RunListItem, "kind" | "day">,
  words: LabelWords,
): string {
  const day = formatShortDay(run.day);
  return fillTemplate(words[TEMPLATE[run.kind]], { day });
}

export function scopeLine(scope: Scoped, words: ScopeWords): string {
  const count = pluralTemplate(words.cells, scope.cell_count);
  const cells = {
    all: words.allCells,
    group: [scope.group_name, count].filter(Boolean).join(words.separator),
    list: count,
  }[scope.cells];
  const kpis =
    scope.kpi_count === null
      ? words.allKpis
      : pluralTemplate(words.kpis, scope.kpi_count);
  return [cells, kpis].join(words.separator);
}
// The run label and scope line E1, E5, E6, D1 and F3 share (P39): "Daily load · 17 Nov", "North cluster · 214 cells · 3 KPIs".
