"use client";

import { type HTMLAttributes, useRef } from "react";

import {
  plotScales,
  TREND,
  trendLayout,
} from "@/components/data-viz/chart-geometry";
import { ChartLegend } from "@/components/data-viz/chart-legend";
import {
  ChartTable,
  type ChartTableData,
} from "@/components/data-viz/chart-table";
import { dayLabels, gridLines } from "@/components/data-viz/trend-axes";
import {
  legendItems,
  type TrendLegend,
} from "@/components/data-viz/trend-legend-items";
import { eventMarkers } from "@/components/data-viz/trend-markers";
import { episodeShade, seriesMarks } from "@/components/data-viz/trend-plot";
import type { TrendData } from "@/components/data-viz/trend-types";
import { useDrawnWidth } from "@/components/data-viz/use-drawn-width";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { mergeClasses } from "@/lib/styling/variants";

export type {
  TrendData,
  TrendPoint,
  TrendTick,
} from "@/components/data-viz/trend-types";

type TrendPeriod = {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

export type TrendChartProps = HTMLAttributes<HTMLDivElement> & {
  label: string;
  data: TrendData;
  legend: TrendLegend;
  table: ChartTableData;
  period?: TrendPeriod;
};

export function TrendChart(props: TrendChartProps) {
  const { label, data, legend, table, period, className, ...rest } = props;
  const frame = useRef<SVGSVGElement>(null);
  const layout = trendLayout(useDrawnWidth(frame));
  const scales = plotScales(data.points.length, data.domain, layout.plot);
  return (
    <div
      className={mergeClasses(
        "flex min-w-0 flex-col gap-card-loose",
        className,
      )}
      {...rest}
    >
      {period ? (
        <SegmentedControl
          aria-label={period.label}
          className="self-end"
          options={period.options}
          value={period.value}
          onChange={period.onChange}
        />
      ) : null}
      <svg
        ref={frame}
        viewBox={`0 0 ${layout.width} ${TREND.height}`}
        height={TREND.height}
        role="img"
        aria-label={label}
        className="block w-full overflow-visible tablet:h-auto"
      >
        {gridLines(data, scales, layout)}
        {dayLabels(data, scales, layout)}
        {episodeShade(data, scales, layout)}
        {eventMarkers(data, scales, layout)}
        {seriesMarks(data, scales, layout)}
      </svg>
      <ChartLegend className="gap-x-trend-legend" items={legendItems(legend)} />
      <ChartTable table={table} />
    </div>
  );
}
// The TrendChart (cs-spark, D4): a day series with axes, band, episode, legend, optional period switch and table.
