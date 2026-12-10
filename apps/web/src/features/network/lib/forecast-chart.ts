import type { ChartTableData } from "@/components/data-viz/chart-table";
import type { TrendData } from "@/components/data-viz/trend-chart";
import { fillTemplate, formatDayWithYear } from "@/lib/format";

import type { Forecast } from "../schemas/forecast-schema";
import { changeFigure, figureText, weekLabel } from "./forecast-text";
import { forecastTicks } from "./forecast-ticks";
import type { ForecastWords } from "./forecast-words";

const numbers = (values: (number | null)[]) =>
  values.filter((value): value is number => value !== null);

function limitBand(row: Forecast, domain: readonly [number, number]) {
  if (row.limit === null) return undefined;
  return row.kpi.direction === "falling"
    ? { low: domain[0], high: row.limit }
    : { low: row.limit, high: domain[1] };
}

export function forecastChartData(
  row: Forecast,
  words: ForecastWords,
): TrendData {
  const past = row.trend.points;
  const ahead = row.projection;
  const values = [
    ...past.map((point) => point.value),
    ...ahead.map(() => null),
  ];
  const lastPast = past.length - 1;
  const projected = ahead.length
    ? values.map((_, index) => {
        if (index === lastPast) return past[lastPast]?.value ?? null;
        return index > lastPast
          ? (ahead[index - lastPast - 1]?.value ?? null)
          : null;
      })
    : undefined;
  const all = numbers([...values, ...(projected ?? []), row.limit]);
  const { values: lines, domain } = forecastTicks(all);
  return {
    points: [...past, ...ahead].map((point, index) => ({
      label: weekLabel(point.period_start),
      value: values[index] ?? null,
    })),
    ticks: lines.map((value) => ({
      value,
      label: figureText(value, row.kpi.unit) ?? "",
    })),
    domain,
    band: limitBand(row, domain),
    comparison: projected,
    markers:
      ahead.length && lastPast >= 0
        ? [{ index: lastPast, label: words.card.now }]
        : undefined,
  };
}

export function forecastLegend(row: Forecast, words: ForecastWords) {
  return {
    line: row.kpi.name,
    comparison: row.projection.length ? words.card.projection : undefined,
    band: row.limit === null ? undefined : words.card.limit,
  };
}

export function forecastTable(
  row: Forecast,
  words: ForecastWords,
): ChartTableData {
  const { card, dash } = words;
  const unit = row.kpi.unit;
  const past = row.trend.points.map((point) => ({
    label: weekLabel(point.period_start),
    cells: [figureText(point.value, unit) ?? dash, dash],
  }));
  const ahead = row.projection.map((point) => ({
    label: weekLabel(point.period_start),
    cells: [dash, figureText(point.value, unit) ?? dash],
  }));
  return {
    caption: fillTemplate(card.tableCaption, {
      kpi: row.kpi.name,
      cell: row.cell.name,
    }),
    columns: [card.weekOf, row.kpi.name, card.projected],
    rows: [...past, ...ahead],
  };
}

export function forecastSentence(row: Forecast, words: ForecastWords): string {
  const { card, dash } = words;
  const values = {
    kpi: row.kpi.name,
    cell: row.cell.name,
    count: row.trend.points.length,
    change: changeFigure(row) ?? dash,
    limit: figureText(row.limit, row.kpi.unit) ?? dash,
    date: row.congestion_on ? formatDayWithYear(row.congestion_on) : dash,
  };
  const form = row.projection.length ? card.sentence : card.sentenceNone;
  return fillTemplate(form, values);
}
// D8's trend card chart (D8 §4): the past line, the projection as the dashed comparison, the limit's side as the band, and its table.
