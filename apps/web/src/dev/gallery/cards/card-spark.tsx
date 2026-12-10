import { tokens } from "@cellscribe/tokens";
import type { ReactNode } from "react";

import type { SparkShape } from "./spark-data";

type CardSparkProps = {
  shape: SparkShape;
  label?: string;
  fluid?: boolean;
  children?: ReactNode;
};

function join(points: SparkShape["points"]) {
  return points.map(([x, y]) => `${x},${y}`).join(" ");
}

export function CardSpark({ shape, label, fluid, children }: CardSparkProps) {
  const [width, height] = shape.box;
  const [band, episode] = [shape.band, shape.episode];
  const startX = shape.points[0]?.[0] ?? 0;
  const endX = shape.points[shape.points.length - 1]?.[0] ?? width;
  const [dotX, dotY, dotR] = shape.dot;
  const line = join(shape.points);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={fluid ? "100%" : width}
      height={height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="block shrink-0 overflow-visible"
    >
      <rect
        className="fill-band"
        x={band[0]}
        y={band[1]}
        width={band[2]}
        height={band[3]}
      />
      {episode ? (
        <rect
          className="fill-episode"
          x={episode[0]}
          y={episode[1]}
          width={episode[2]}
          height={episode[3]}
        />
      ) : null}
      <polygon
        className="fill-accent-soft stroke-none"
        points={`${line} ${endX},${shape.floor} ${startX},${shape.floor}`}
      />
      <polyline
        className="fill-none stroke-accent"
        strokeWidth={tokens.chart.line}
        strokeLinejoin="round"
        strokeLinecap="round"
        points={line}
      />
      <circle
        className="fill-accent stroke-surface-1"
        strokeWidth={tokens.chart.dotRing}
        cx={dotX}
        cy={dotY}
        r={dotR}
      />
      {children}
    </svg>
  );
}
// A chart of the Cards board drawn as the export draws it: its band, series, area and end dot, at the export's own geometry.
