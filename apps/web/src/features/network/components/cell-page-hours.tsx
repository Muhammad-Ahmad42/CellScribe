"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { ChartTable } from "@/components/data-viz/chart-table";
import { DayFilter } from "@/components/ui/day-filter";

import { useCellSeries } from "../hooks/use-cell-page-reads";
import { seriesChart } from "../lib/cell-page-chart";
import { chartTable } from "../lib/cell-page-chart-table";
import { dayText } from "../lib/cell-page-figures";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageChart } from "./cell-page-chart-chunk";
import { CellPageChartSkeleton } from "./cell-page-chart-skeleton";

type CellPageHoursProps = {
  workspaceId: string;
  cell: { id: number; name: string };
  kpi: { code: string; name: string; unit: string };
  day: string;
  latest: string;
  asTable: boolean;
  words: CellPageWords;
  access: PartErrorWords;
  onDay: (day: string | null) => void;
};

export function CellPageHours(props: CellPageHoursProps) {
  const { workspaceId, cell, kpi, day, latest, words, access } = props;
  const query = { cellId: cell.id, kpi: kpi.code, from: day, to: day };
  const read = useCellSeries(workspaceId, { ...query, grain: "hour" }, true);
  const series = read.resource.data;
  const ctx = { cell: cell.name, kpi, words };
  const text = dayText(day);
  return (
    <div className="flex flex-col gap-card-loose">
      {props.asTable ? null : (
        <FilterBar>
          <div className="flex flex-col gap-field">
            <span
              aria-hidden="true"
              className="text-label tracking-label text-text"
            >
              {words.kpi.day}
            </span>
            <DayFilter
              day={day}
              today={latest}
              text={text}
              groupLabel={words.kpi.day}
              previousLabel={words.kpi.previousDay}
              nextLabel={words.kpi.nextDay}
              chooseLabel={`${words.kpi.day}, ${text}`}
              onChange={(next) => props.onDay(next >= latest ? null : next)}
            />
          </div>
        </FilterBar>
      )}
      {read.resource.status === "error" ? (
        <PartError
          title={words.kpi.error}
          error={read.resource.error}
          access={access}
          onRetry={read.retry}
        />
      ) : !series ? (
        <CellPageChartSkeleton />
      ) : props.asTable ? (
        <ChartTable visible table={chartTable(series, ctx)} />
      ) : (
        <CellPageChart
          title={words.kpi.error}
          access={access}
          chart={seriesChart(series, ctx)}
        />
      )}
    </div>
  );
}
// D5's By hour (D5 §7): the Day control, then the day's 24 hours against each hour's usual value, as a chart or as its table.
