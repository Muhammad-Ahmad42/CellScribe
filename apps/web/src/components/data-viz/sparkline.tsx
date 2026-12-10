import { tokens } from "@cellscribe/tokens";
import type { SVGAttributes } from "react";

import {
  areaPath,
  bandEdges,
  extent,
  isValue,
  linePath,
  plotScales,
  spanEdges,
  SPARK_DOT,
  type Band,
  type Domain,
  type Scales,
  type Series,
  type Span,
} from "@/components/data-viz/chart-geometry";
import { mergeClasses } from "@/lib/styling/variants";

export type SparkSize = Exclude<keyof typeof tokens.spark, "dot">;

type SparkData = {
  values: Series;
  size?: SparkSize;
  weight?: "regular" | "strong";
  band?: Band;
  comparison?: Series;
  episode?: Span;
  area?: boolean;
  endDot?: boolean;
  domain?: Domain;
};

type SparklineProps = Omit<SVGAttributes<SVGSVGElement>, "values"> &
  SparkData & { label?: string; reveal?: boolean };

type Shape = Scales & { width: number; height: number };

function geometry(data: SparkData): Shape {
  const [width, height] = tokens.spark[data.size ?? "row"];
  const { values, comparison = [], band } = data;
  const domain =
    data.domain ?? extent([...values, ...comparison, band?.low, band?.high]);
  const plot = {
    start: 0,
    end: width,
    top: SPARK_DOT,
    bottom: height - SPARK_DOT,
  };
  return { width, height, ...plotScales(values.length, domain, plot) };
}

function lineWidth({ weight, size = "row" }: SparkData) {
  const strong = weight ? weight === "strong" : size !== "row";
  return strong ? tokens.chart.lineKpi : tokens.chart.line;
}

function backdrop({ band, episode, area, values }: SparkData, shape: Shape) {
  return (
    <>
      {episode ? (
        <rect
          className="fill-episode"
          y={0}
          height={shape.height}
          {...spanEdges(episode, shape, [0, shape.width])}
        />
      ) : null}
      {band ? (
        <rect
          className="fill-band"
          x={0}
          width={shape.width}
          {...bandEdges(band, shape)}
        />
      ) : null}
      {area ? (
        <path
          className="fill-accent-soft stroke-none"
          d={areaPath(values, shape, shape.height)}
        />
      ) : null}
    </>
  );
}

function strokes(data: SparkData, shape: Shape) {
  const { values, comparison, endDot } = data;
  const end = values.findLastIndex(isValue);
  return (
    <>
      {comparison ? (
        <path
          className="fill-none stroke-series-2"
          strokeWidth={tokens.chart.comparison}
          strokeDasharray={tokens.chart.comparisonDash.join(" ")}
          d={linePath(comparison, shape)}
        />
      ) : null}
      <path
        className="fill-none stroke-accent"
        strokeWidth={lineWidth(data)}
        strokeLinejoin="round"
        strokeLinecap="round"
        d={linePath(values, shape)}
      />
      {endDot && end >= 0 ? (
        <circle
          className="fill-accent stroke-surface-1"
          strokeWidth={tokens.chart.dotRing}
          cx={shape.x(end)}
          cy={shape.y(values[end] ?? 0)}
          r={SPARK_DOT}
        />
      ) : null}
    </>
  );
}

function split({
  values,
  size,
  weight,
  band,
  comparison,
  episode,
  area,
  endDot,
  domain,
  ...rest
}: SparklineProps) {
  const chart = { values, size, weight, band, comparison, episode, area };
  return { chart: { ...chart, endDot, domain }, rest };
}

export function Sparkline(props: SparklineProps) {
  const { chart, rest } = split(props);
  const { label, reveal, className, ...svg } = rest;
  const shape = geometry(chart);
  return (
    <svg
      viewBox={`0 0 ${shape.width} ${shape.height}`}
      width={shape.width}
      height={shape.height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={mergeClasses(
        "block shrink-0 overflow-visible",
        reveal && "line-reveal",
        className,
      )}
      {...svg}
    >
      {backdrop(chart, shape)}
      {strokes(chart, shape)}
    </svg>
  );
}
// The Sparkline (cs-spark): a series on its normal band, with optional area, comparison, episode, end dot and first reveal.
