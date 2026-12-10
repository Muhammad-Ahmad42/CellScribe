import type { HTMLAttributes } from "react";

import { ChartLegend } from "@/components/data-viz/chart-legend";
import {
  ChartTable,
  type ChartTableData,
} from "@/components/data-viz/chart-table";
import { mergeClasses } from "@/lib/styling/variants";

const LEVELS = [
  "bg-heatmap-0",
  "bg-heatmap-1",
  "bg-heatmap-2",
  "bg-heatmap-3",
] as const;
const CRITICAL = "shadow-(--shadow-heatmap-critical)";
const MISSING = "shadow-(--shadow-pill-outline)";
const SWATCH = "size-heatmap-swatch rounded-heatmap-cell";

export type HeatmapDay = {
  level: 0 | 1 | 2 | 3;
  critical?: boolean;
  missing?: boolean;
};
export type HeatmapRow = { label: string; days: HeatmapDay[] };
type HeatmapLegend = {
  normal: string;
  far: string;
  critical: string;
  missing?: string;
};

type HeatmapProps = HTMLAttributes<HTMLDivElement> & {
  label: string;
  rows: HeatmapRow[];
  axis: { start: string; end: string };
  legend: HeatmapLegend;
  table: ChartTableData;
};

export function dayClasses({ level, critical, missing }: HeatmapDay) {
  return mergeClasses(
    "block h-heatmap-cell rounded-heatmap-cell transition-colors",
    missing ? MISSING : LEVELS[level],
    critical && CRITICAL,
  );
}

function groupRow({ label, days }: HeatmapRow, columns: string) {
  return (
    <div
      key={label}
      className="grid items-center gap-heatmap"
      style={{ gridTemplateColumns: columns }}
    >
      <span className="min-w-0 truncate text-meta-inline text-text-muted">
        {label}
      </span>
      {days.map((day, index) => (
        <span key={index} className={dayClasses(day)} />
      ))}
    </div>
  );
}

export function legendItems(legend: HeatmapLegend, rows: HeatmapRow[]) {
  const { missing } = legend;
  const gaps = rows.some(({ days }) => days.some((day) => day.missing));
  return [
    { key: "normal", mark: `${SWATCH} ${LEVELS[0]}`, label: legend.normal },
    { key: "far", mark: `${SWATCH} ${LEVELS[3]}`, label: legend.far },
    {
      key: "critical",
      mark: `${SWATCH} ${LEVELS[3]} ${CRITICAL}`,
      label: legend.critical,
    },
    ...(missing && gaps
      ? [{ key: "missing", mark: `${SWATCH} ${MISSING}`, label: missing }]
      : []),
  ];
}

export function Heatmap({
  label,
  rows,
  axis,
  legend,
  table,
  className,
  ...rest
}: HeatmapProps) {
  const count = Math.max(0, ...rows.map((row) => row.days.length));
  const columns = `var(--spacing-heatmap-label) repeat(${count}, minmax(0, 1fr))`;
  return (
    <div
      className={mergeClasses("flex grow flex-col gap-3", className)}
      {...rest}
    >
      <div role="img" aria-label={label} className="flex flex-col gap-1">
        {rows.map((row) => groupRow(row, columns))}
        <div className="mt-heatmap-axis grid grid-cols-[var(--spacing-heatmap-label)_repeat(2,minmax(0,1fr))] items-center gap-heatmap text-heatmap-axis text-text-muted tabular-nums">
          <span />
          <span>{axis.start}</span>
          <span className="text-end">{axis.end}</span>
        </div>
      </div>
      <ChartLegend
        className="mt-auto gap-x-heatmap-legend"
        items={legendItems(legend, rows)}
      />
      <ChartTable table={table} />
    </div>
  );
}
// The Heatmap (hm, D1; P14): groups by day in four strengths, critical days ringed, a missing day outlined, dates, legend and table.
