import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { FigureSourceWords } from "./figure-source-words";
import type { Fact } from "./worklist-types";

export type FactMark = {
  id: string;
  tone: "info" | "warning";
  lead: string;
  line: string;
};

const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.4375;

function replaced(fact: Fact, own: FigureSourceWords, zone: string) {
  const old = fact.loads.find((load) => load.state === "superseded");
  const next =
    fact.loads.find((load) => load.id === old?.superseded_by) ??
    fact.loads.find((load) => load.state === "current");
  if (!old || !next) return [];
  const { lead, line } = own.banners.replaced;
  return [
    {
      id: "replaced",
      tone: "warning" as const,
      lead,
      line: fillTemplate(line, {
        old: old.file.name,
        new: next.file.name,
        date: formatInstantDayWithYear(next.loaded_at, zone),
        time: formatClock(next.loaded_at, zone),
      }),
    },
  ];
}

function gone(fact: Fact, own: FigureSourceWords, zone: string): FactMark[] {
  const file = fact.loads.find((load) => load.file.removed_at)?.file;
  const marks: FactMark[] = [];
  if (file?.removed_at) {
    const span = Date.parse(file.removed_at) - Date.parse(file.received_at);
    const { lead, line } = own.banners.fileGone;
    marks.push({
      id: "file",
      tone: "info",
      lead,
      line: fillTemplate(line, {
        date: formatInstantDayWithYear(file.removed_at, zone),
        days: Math.round(span / DAY_MS),
      }),
    });
  }
  const { rows } = fact;
  if (rows?.removed_at) {
    const { lead, line } = own.banners.rowsGone;
    marks.push({
      id: "rows",
      tone: "info",
      lead,
      line: fillTemplate(line, {
        date: formatInstantDayWithYear(rows.removed_at, zone),
        months: Math.round((rows.kept_for_days ?? 0) / MONTH_DAYS),
      }),
    });
  }
  return marks;
}

function figure(fact: Fact, own: FigureSourceWords): FactMark[] {
  const { coverage, kpi } = fact;
  const marks: FactMark[] = [];
  if (coverage && coverage.hours < coverage.of) {
    const { lead, line } = own.banners.partial;
    const values = { hours: coverage.hours, of: coverage.of };
    marks.push({
      id: "partial",
      tone: "warning",
      lead,
      line: fillTemplate(line, values),
    });
  }
  if (kpi?.approximate) {
    const { lead, line } = own.banners.approximate;
    const weight = kpi.weight_kpi_name ?? "";
    marks.push({
      id: "approximate",
      tone: "warning",
      lead,
      line: fillTemplate(line, { weight }),
    });
  }
  return marks;
}

export function factMarks(
  fact: Fact,
  own: FigureSourceWords,
  zone: string,
): FactMark[] {
  return [
    ...replaced(fact, own, zone),
    ...gone(fact, own, zone),
    ...figure(fact, own),
  ];
}
// O5's marks (O5 §8): a corrected file that replaced the rows, a file or rows no longer kept, partial coverage and an approximate rate.
