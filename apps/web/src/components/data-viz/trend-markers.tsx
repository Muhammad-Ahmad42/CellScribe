import { tokens } from "@cellscribe/tokens";

import {
  TREND,
  type Scales,
  type TrendLayout,
} from "@/components/data-viz/chart-geometry";
import type { TrendData } from "@/components/data-viz/trend-types";

export function eventMarkers(
  { markers }: TrendData,
  { x }: Scales,
  { plot }: TrendLayout,
) {
  if (!markers?.length) return null;
  return markers.map((marker, index) => (
    <g key={`${marker.index}-${index}`}>
      <line
        className="stroke-series-2"
        strokeWidth={tokens.chart.grid}
        x1={x(marker.index)}
        x2={x(marker.index)}
        y1={plot.top}
        y2={plot.bottom}
      />
      {marker.label ? (
        <text
          className="fill-text-muted text-axis"
          x={x(marker.index) + TREND.nudge}
          y={plot.top + TREND.gap}
        >
          {marker.label}
        </text>
      ) : null}
    </g>
  ));
}
// The TrendChart's marker part (D8 §5; D5, D10): a vertical series-2 line at grid width per event, with an optional label.
