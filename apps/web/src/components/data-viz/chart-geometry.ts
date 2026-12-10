import { tokens } from "@cellscribe/tokens";
import { scaleLinear, type ScaleLinear } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";

export type Series = readonly (number | null)[];
export type Band = { low: number; high: number };
export type Span = { start: number; end: number };
export type Domain = readonly [number, number];
export type Plot = { start: number; end: number; top: number; bottom: number };
export type Scales = {
  x: ScaleLinear<number, number>;
  y: ScaleLinear<number, number>;
  step: number;
};

const [TREND_WIDTH, TREND_HEIGHT] = tokens.trend.viewBox;
const TREND_EDGE = tokens.trend.edge;

export const SPARK_DOT = tokens.spark.dot;

export const TREND = {
  width: TREND_WIDTH,
  height: TREND_HEIGHT,
  axisBaseline: TREND_HEIGHT - TREND_EDGE,
  plot: {
    start: 40,
    end: TREND_WIDTH - TREND_EDGE,
    top: TREND_EDGE,
    bottom: 170,
  },
  gap: 8,
  nudge: 4,
  episode: { top: 4, bottom: 164 },
  dot: { point: 3.5, last: 4.5 },
} as const;

export type TrendLayout = { width: number; plot: Plot; narrow: boolean };

type Drawn = { width: number | null; narrow: boolean };

export function trendLayout({ width: drawn, narrow }: Drawn): TrendLayout {
  const width = drawn ?? TREND.width;
  const plot = { ...TREND.plot, end: width - TREND_EDGE };
  return { width, plot, narrow };
}

export const isValue = (value: number | null): value is number =>
  value !== null;

export function extent(series: (number | null | undefined)[]): Domain {
  const numbers = series.filter((value) => typeof value === "number");
  if (!numbers.length) return [0, 1];
  return [Math.min(...numbers), Math.max(...numbers)];
}

export function plotScales(count: number, domain: Domain, plot: Plot): Scales {
  const last = Math.max(count - 1, 1);
  return {
    x: scaleLinear().domain([0, last]).range([plot.start, plot.end]),
    y: scaleLinear().domain(domain).range([plot.bottom, plot.top]),
    step: (plot.end - plot.start) / last,
  };
}

export function linePath(values: Series, { x, y }: Scales) {
  const path = line<number | null>()
    .defined(isValue)
    .curve(curveMonotoneX)
    .x((_, index) => x(index))
    .y((value) => y(value ?? 0));
  return path(values) ?? undefined;
}

export function areaPath(values: Series, { x, y }: Scales, base: number) {
  const path = area<number | null>()
    .defined(isValue)
    .curve(curveMonotoneX)
    .x((_, index) => x(index))
    .y0(base)
    .y1((value) => y(value ?? 0));
  return path(values) ?? undefined;
}

export function spanEdges(span: Span, { x, step }: Scales, limits: Domain) {
  const from = Math.max(x(span.start) - step / 2, limits[0]);
  const to = Math.min(x(span.end) + step / 2, limits[1]);
  return { x: from, width: to - from };
}

export function bandEdges(band: Band, { y }: Scales) {
  return { y: y(band.high), height: y(band.low) - y(band.high) };
}
// Chart geometry for the data-viz kit (06 §10): d3 scales, smooth monotone paths (P243), spans, bands and the D4 trend layout.
