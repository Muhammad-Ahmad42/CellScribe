import { tokens } from "@cellscribe/tokens";

const BOX = [360, 96] as const;
const BAND = [0, 22, 360, 18] as const;
const POINTS = [
  [0, 30],
  [30, 28],
  [60, 32],
  [90, 29],
  [120, 27],
  [150, 31],
  [180, 30],
  [210, 58],
  [240, 82],
  [270, 74],
  [300, 44],
  [330, 32],
  [360, 29],
] as const;

const line = POINTS.map(([x, y]) => `${x},${y}`).join(" ");

export function GlassSpark() {
  const [width, height] = BOX;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      aria-hidden="true"
      className="block overflow-visible"
    >
      <rect
        className="fill-band"
        x={BAND[0]}
        y={BAND[1]}
        width={BAND[2]}
        height={BAND[3]}
      />
      <polygon
        className="fill-accent-soft stroke-none"
        points={`${line} ${width},${height} 0,${height}`}
      />
      <polyline
        className="fill-none stroke-accent"
        strokeWidth={tokens.chart.line}
        strokeLinejoin="round"
        strokeLinecap="round"
        points={line}
      />
    </svg>
  );
}
// The Glass board's KPI chart, drawn at the export's own geometry: the normal band, the area and the line.
