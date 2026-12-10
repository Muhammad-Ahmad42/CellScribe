import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatFigure,
  formatInstantDay,
  formatNumber,
} from "@/lib/format";

import type { FigureSourceWords } from "./figure-source-words";
import type { Fact, FactRow, FactRowPage } from "./worklist-types";

type Own = FigureSourceWords;
type Column = FactRowPage["columns"][number];

export type Cell = { text: string; reason: string | null };

const INSTANTS = new Set(["raised", "cleared"]);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function humanise(key: string): string {
  const spaced = key.replaceAll("_", " ");
  return spaced.charAt(0).toLocaleUpperCase() + spaced.slice(1);
}

export function columnTitle(key: string, fact: Fact, own: Own): string {
  if (fact.kpi && key === fact.kpi.code) return fact.kpi.name;
  return own.rows.column[key] ?? humanise(key);
}

function usedText(value: string, own: Own): string {
  if (value === "yes") return own.rows.yes;
  return value === "outage" ? own.rows.usedOutage : own.rows.usedChange;
}

function textOf(
  value: string | number,
  column: Column,
  own: Own,
  zone: string,
) {
  if (typeof value === "number") {
    const unit = column.unit ?? "";
    return unit && unit !== "count"
      ? formatFigure(value, unit)
      : formatNumber(value);
  }
  if (column.key === "used") return usedText(value, own);
  if (INSTANTS.has(column.key)) {
    const day = formatInstantDay(value, zone);
    return `${day} · ${formatClock(value, zone)}`;
  }
  return DAY.test(value) ? formatDayWithYear(value) : value;
}

export function cellOf(
  row: FactRow,
  column: Column,
  own: Own,
  zone: string,
): Cell {
  const value = row.values[column.key];
  if (value === null || value === undefined) {
    const code = row.missing[column.key];
    const reason = code ? own.rows.reason[code] : null;
    return { text: own.rows.dash, reason };
  }
  return { text: textOf(value, column, own, zone), reason: null };
}

export function marksOf(row: FactRow, own: Own): string[] {
  return row.marks.map((mark) => own.rows.mark[mark]);
}

export function rowName(row: FactRow, own: Own): string {
  return fillTemplate(own.rows.row, { row: row.file_row });
}
// O5's source rows as words (O5 §4.1): a column's title, a value with its unit, a missing value as a dash with its reason, marks.
