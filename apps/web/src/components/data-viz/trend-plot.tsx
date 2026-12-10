import { tokens } from "@cellscribe/tokens";

import {
  bandEdges,
  isValue,
  linePath,
  spanEdges,
  TREND,
  type Scales,
  type Series,
  type TrendLayout,
} from "@/components/data-viz/chart-geometry";
import type { TrendData } from "@/components/data-viz/trend-types";

const { gap: GAP, nudge: NUDGE } = TREND;

export function episodeShade(
  { episode }: TrendData,
  scales: Scales,
  { plot, width, narrow }: TrendLayout,
) {
  if (!episode) return null;
  const edges = spanEdges(episode, scales, [plot.start - GAP, plot.end + GAP]);
  const { top, bottom } = TREND.episode;
  const backwards = narrow && edges.x > width / 2;
  return (
    <>
      <rect className="fill-episode" y={top} height={bottom - top} {...edges} />
      <text
        className="fill-text text-axis"
        x={backwards ? edges.x + edges.width - NUDGE : edges.x + GAP}
        y={bottom - NUDGE}
        textAnchor={backwards ? "end" : undefined}
      >
        {episode.label}
      </text>
    </>
  );
}

function dots(values: Series, { episode }: TrendData, scales: Scales) {
  const last = values.findLastIndex(isValue);
  const first = episode?.start ?? last;
  return values.map((value, index) =>
    value === null || index < first || index > last ? null : (
      <circle
        key={index}
        className="fill-accent stroke-surface-1"
        strokeWidth={tokens.chart.dotRing}
        cx={scales.x(index)}
        cy={scales.y(value)}
        r={index === last ? TREND.dot.last : TREND.dot.point}
      />
    ),
  );
}

export function seriesMarks(
  data: TrendData,
  scales: Scales,
  { plot }: TrendLayout,
) {
  const values = data.points.map((point) => point.value);
  return (
    <>
      {data.band ? (
        <rect
          className="fill-band"
          x={plot.start}
          width={plot.end - plot.start}
          {...bandEdges(data.band, scales)}
        />
      ) : null}
      {data.comparison ? (
        <path
          className="fill-none stroke-series-2"
          strokeWidth={tokens.chart.comparison}
          strokeDasharray={tokens.chart.comparisonDash.join(" ")}
          d={linePath(data.comparison, scales)}
        />
      ) : null}
      <path
        className="fill-none stroke-accent"
        strokeWidth={tokens.chart.lineTrend}
        strokeLinejoin="round"
        strokeLinecap="round"
        d={linePath(values, scales)}
      />
      {dots(values, data, scales)}
    </>
  );
}
// The TrendChart's drawing: the episode shade and label, the normal band, the comparison and the line with its dots.
