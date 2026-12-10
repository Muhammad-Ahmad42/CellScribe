const LINE = "h-legend-line-thickness w-legend-line-length rounded-legend-line";
const SWATCH =
  "h-legend-swatch-height w-legend-swatch-width rounded-legend-swatch";
const MARKS = {
  line: `${LINE} bg-accent`,
  comparison: `${LINE} bg-series-2`,
  band: `${SWATCH} bg-band`,
  episode: `${SWATCH} bg-episode`,
} as const;

export type TrendLegend = Partial<Record<keyof typeof MARKS, string>>;

export function legendItems(legend: TrendLegend) {
  const keys = Object.keys(MARKS) as (keyof TrendLegend)[];
  return keys.flatMap((key) => {
    const label = legend[key];
    return label ? [{ key, mark: MARKS[key], label }] : [];
  });
}
// The TrendChart's legend entries: a mark and a word for each key the caller passes.
