import { figureText, fill, rangeEdges } from "../lib/cell-page-figures";
import type { CellSeries } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageHeadlineProps = { series: CellSeries; words: CellPageWords };

export function CellPageHeadline({ series, words }: CellPageHeadlineProps) {
  const last = series.points.at(-1);
  if (!last) return null;
  const { unit } = series;
  const value = last.value === null ? words.dash : figureText(last.value, unit);
  const normal =
    last.median != null && last.low !== null && last.high !== null
      ? fill(words.kpi.vs, {
          median: figureText(last.median, unit),
          ...rangeEdges(last.low, last.high, unit),
        })
      : null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-figure-lg tabular-nums">{value}</span>
      {normal ? (
        <span className="text-body text-text-muted tabular-nums">{normal}</span>
      ) : null}
    </p>
  );
}
// D5's KPI headline, as D4's (D5 §8): the latest value, then its normal for this cell and the normal range.
