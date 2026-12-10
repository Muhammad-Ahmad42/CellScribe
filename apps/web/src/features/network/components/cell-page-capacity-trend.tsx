"use client";

import { type ReactNode, useState } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { ChartTable } from "@/components/data-viz/chart-table";
import { SegmentedControl } from "@/components/ui/segmented-control";

import {
  capacityChart,
  perWeekText,
  weeksText,
} from "../lib/cell-page-capacity";
import { dayText, figureText, fill } from "../lib/cell-page-figures";
import type { CellForecast } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageChart } from "./cell-page-chart-chunk";
import { CellPageNextHour } from "./cell-page-next-hour";

type CellPageCapacityTrendProps = {
  row: CellForecast;
  words: CellPageWords;
  access: PartErrorWords;
};

export function CellPageCapacityTrend({
  row,
  words,
  access,
}: CellPageCapacityTrendProps) {
  const own = words.capacity;
  const [view, setView] = useState("chart");
  const chart = capacityChart(row, words);
  const shown = (value: number | null) =>
    value === null ? words.dash : figureText(value, row.kpi.unit);
  const pairs: [string, ReactNode][] = [
    [own.now, shown(row.now)],
    [own.limit, shown(row.limit)],
    [own.changeWeek, perWeekText(row, words)],
    [own.nextHour, <CellPageNextHour key="next" row={row} words={words} />],
  ];
  return (
    <>
      {row.weeks_to_congestion === null ? null : (
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-figure-lg tabular-nums">
            {weeksText(row.weeks_to_congestion, own)}
          </span>
          <span className="text-body text-text-muted">
            {fill(own.headline, {
              kpi: row.kpi.name,
              limit: shown(row.limit),
              date: row.congestion_on ? dayText(row.congestion_on) : words.dash,
            })}
          </span>
        </p>
      )}
      <SegmentedControl
        aria-label={own.view}
        className="self-start"
        options={[
          { value: "chart", label: own.chart },
          { value: "table", label: own.table },
        ]}
        value={view}
        onChange={setView}
      />
      {view === "table" ? (
        <ChartTable visible table={chart.table} />
      ) : (
        <CellPageChart title={own.error} access={access} chart={chart} />
      )}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 tablet:grid-cols-4">
        {pairs.map(([term, value]) => (
          <div key={term} className="flex flex-col gap-1">
            <dt className="text-meta text-text-muted">{term}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
// D5's capacity trend, as D8's trend card (D8 §4): weeks to its limit, Chart or Table, then now, limit, change a week and next hour.
