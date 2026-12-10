import type { EpisodeSeries } from "../lib/episode-types";
import type { EpisodeOwnWords } from "../lib/episode-words";
import { figureText, fillWords } from "../lib/format-figures";

type EpisodeHeadlineProps = { series: EpisodeSeries; own: EpisodeOwnWords };

export function EpisodeHeadline({ series, own }: EpisodeHeadlineProps) {
  const { unit } = series.kpi;
  const latest = series.points.findLast((point) => point.value !== null);
  const { normal } = series;
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-stack-tight">
      {latest?.value == null ? null : (
        <span className="text-figure-xl tabular-nums">
          {figureText(latest.value, unit)}
        </span>
      )}
      {normal ? (
        <span className="text-body tabular-nums">
          {own.vs}{" "}
          <span className="font-semibold">
            {figureText(normal.median, unit)}
          </span>{" "}
          {own.normalFor}{" "}
          <span className="text-text-muted">
            {fillWords(own.normalRange, {
              low: figureText(normal.low, unit),
              high: figureText(normal.high, unit),
            })}
          </span>
        </span>
      ) : null}
    </div>
  );
}
// D3's headline (D3 §4): the latest value across the episode's cells against their normal and its range.
