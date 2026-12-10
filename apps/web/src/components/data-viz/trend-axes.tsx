import { tokens } from "@cellscribe/tokens";

import {
  TREND,
  type Scales,
  type TrendLayout,
} from "@/components/data-viz/chart-geometry";
import type { TrendData } from "@/components/data-viz/trend-types";

const { gap: GAP, nudge: NUDGE } = TREND;
const AXIS = "fill-text-muted text-axis";

export function gridLines(
  { ticks }: TrendData,
  { y }: Scales,
  { plot }: TrendLayout,
) {
  return ticks.map(({ value, label }) => (
    <g key={value}>
      <line
        className="stroke-grid"
        strokeWidth={tokens.chart.grid}
        x1={plot.start}
        x2={plot.end}
        y1={y(value)}
        y2={y(value)}
      />
      <text
        className={AXIS}
        x={plot.start - GAP}
        y={y(value) + NUDGE}
        textAnchor="end"
      >
        {label}
      </text>
    </g>
  ));
}

export function dayLabels(
  { points }: TrendData,
  { x }: Scales,
  { narrow }: TrendLayout,
) {
  const last = points.length - 1;
  const ends = [
    [0, "start"],
    [last, "end"],
  ] as const;
  const middle = [Math.floor(last / 2), "middle"] as const;
  const marks = new Map(narrow ? ends : [ends[0], middle, ends[1]]);
  return [...marks].map(([index, anchor]) => (
    <text
      key={index}
      className={AXIS}
      x={x(index)}
      y={TREND.axisBaseline}
      textAnchor={anchor}
    >
      {points[index]?.label}
    </text>
  ));
}
// The TrendChart's axes: the grid lines with their value labels, and the day labels: three, or the first and last when narrow.
