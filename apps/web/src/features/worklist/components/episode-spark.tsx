import { ChartTable } from "@/components/data-viz/chart-table";
import { Sparkline } from "@/components/data-viz/sparkline";

import { episodeIndex, sparkDays } from "../lib/episode-text";
import { dayText, fillWords, figureText } from "../lib/format-figures";
import { sparkScale } from "../lib/spark-scale";
import type { Episode } from "../lib/worklist-types";
import type { EpisodesWords } from "../lib/worklist-words";

const HALF_DAY = 0.5;

type EpisodeSparkProps = {
  episode: Episode;
  runDay: string | null;
  words: EpisodesWords;
};

export function EpisodeSpark({ episode, runDay, words }: EpisodeSparkProps) {
  const { values, band, episode_from: from } = episode.spark;
  const days = runDay ? sparkDays(runDay, values.length) : [];
  const start = episodeIndex(days, from);
  const names = { kpi: episode.kpi_short_names[0] ?? "", name: episode.name };
  const label = fillWords(words.own.sparkLabel, {
    ...names,
    steady: Math.max(start, 0),
    from: from ? dayText(from) : "",
  });
  const valueText = (value: number | null | undefined) =>
    typeof value === "number" ? figureText(value, "") : words.shared.dash;
  return (
    <>
      <Sparkline
        size="episode"
        values={values}
        band={band ?? undefined}
        domain={sparkScale(episode.spark, "episode")}
        episode={
          start >= 0
            ? { start: start - HALF_DAY, end: values.length - 1 }
            : undefined
        }
        endDot
        label={start >= 0 ? label : fillWords(words.own.sparkCaption, names)}
      />
      {days.length ? (
        <ChartTable
          table={{
            caption: fillWords(words.own.sparkCaption, names),
            columns: [words.own.day, words.own.value],
            rows: days.map((day, index) => ({
              label: dayText(day),
              cells: [valueText(values[index])],
            })),
          }}
        />
      ) : null}
    </>
  );
}
// An episode's sparkline (E6 §4, §12): the band, the shaded episode and the end dot, with a sentence and a hidden table of its days.
