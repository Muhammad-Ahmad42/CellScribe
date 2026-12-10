import {
  fillTemplate,
  formatDayWithYear,
  formatFigure,
  formatShortDay,
  pluralTemplate,
} from "@/lib/format";

import type { Forecast } from "../schemas/forecast-schema";
import type { ForecastWords } from "./forecast-words";

const MINUS = "−";

export function figureText(value: number | null, unit: string): string | null {
  if (value === null) return null;
  return formatFigure(value, unit).replace(/^-/, MINUS);
}

export function changeFigure(row: Forecast): string | null {
  return figureText(row.change_per_week, row.kpi.unit);
}

export function unsignedChange(row: Forecast): string | null {
  const change = row.change_per_week;
  return change === null ? null : figureText(Math.abs(change), row.kpi.unit);
}

export function weeksText(row: Forecast, words: ForecastWords): string | null {
  const weeks = row.weeks_to_congestion;
  if (weeks === null) return null;
  if (weeks === 0) return words.atLimit;
  if (weeks < 1) return words.underWeek;
  return pluralTemplate(words.weeks, Math.round(weeks));
}

export function aroundText(row: Forecast, words: ForecastWords): string | null {
  if (!row.congestion_on) return null;
  return fillTemplate(words.around, {
    date: formatDayWithYear(row.congestion_on),
  });
}

export function reasonText(row: Forecast, words: ForecastWords): string {
  const reason = row.reason ?? "not_near_limit";
  const day = row.last_data_on ? formatDayWithYear(row.last_data_on) : "";
  return fillTemplate(words.reasons[reason], { day });
}

export function sparkSentence(row: Forecast, words: ForecastWords): string {
  const change = unsignedChange(row) ?? words.dash;
  const weeks = weeksText(row, words);
  if (weeks === null) {
    return fillTemplate(words.spark.none, {
      change: changeFigure(row) ?? words.dash,
    });
  }
  const falling = (row.change_per_week ?? 0) < 0;
  const form = falling ? words.spark.falling : words.spark.rising;
  return fillTemplate(form, { change, weeks });
}

export function groupsLine(row: Forecast): string {
  return row.cell.groups.map((group) => group.name).join(", ");
}

export function cellSub(row: Forecast, words: ForecastWords): string {
  return fillTemplate(words.cellSub, {
    site: row.cell.site,
    band: row.cell.band ?? words.dash,
  });
}

export const weekLabel = (day: string) => formatShortDay(day);

export const lacksHistory = (rows: readonly Forecast[]) =>
  rows.length > 0 && rows.every((row) => row.reason === "not_enough_history");
// D8's figures in words (D8 §6, §8): weeks to congestion, "around 15 Dec 2026", the change with a true minus, a dash's reason.
