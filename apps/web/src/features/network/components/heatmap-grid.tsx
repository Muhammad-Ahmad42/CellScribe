"use client";

import { ChartLegend } from "@/components/data-viz/chart-legend";
import { legendItems } from "@/components/data-viz/heatmap";

import { axisOf, kitRows } from "../lib/network-health-view";
import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HeatmapRowData } from "../schemas/network-health-schema";
import { HeatmapRow } from "./heatmap-row";

type HeatmapGridProps = {
  rows: readonly HeatmapRowData[];
  days: readonly string[];
  words: NetworkHealthWords;
  cellHref: (cellId: number) => string;
  onPickGroup: (groupId: string) => void;
};

export function HeatmapGrid(props: HeatmapGridProps) {
  const { rows, days, words } = props;
  const axis = axisOf(days);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-heatmap">
        {rows.map((row) => (
          <HeatmapRow
            key={row.id}
            row={row}
            words={words}
            cellHref={props.cellHref}
            onPickGroup={props.onPickGroup}
          />
        ))}
        <div className="mt-heatmap-axis flex gap-heatmap text-heatmap-axis text-text-muted tabular-nums">
          <span className="w-heatmap-label shrink-0" />
          <span>{axis.start}</span>
          <span className="ms-auto">{axis.end}</span>
        </div>
      </div>
      <ChartLegend
        className="gap-x-heatmap-legend"
        items={legendItems(words.heatmap.legend, kitRows(rows))}
      />
    </div>
  );
}
// The heatmap's grid (D6 §4): a row per group or cell, the first and last day under it, and the legend with "No data" when a day has none.
