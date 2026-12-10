import { Sparkline } from "@/components/data-viz/sparkline";
import { Card } from "@/components/ui/card";

import { aroundText, sparkSentence, weeksText } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastCellButton } from "./forecast-cell-button";
import { ForecastNextHour } from "./forecast-next-hour";
import { ForecastNoProjection } from "./forecast-no-projection";
import { ForecastNowLimit } from "./forecast-now-limit";

type ForecastRowCardProps = {
  row: Forecast;
  chosen: boolean;
  hourly: boolean;
  words: ForecastWords;
  onPick: (row: Forecast) => void;
};

export function ForecastRowCard(props: ForecastRowCardProps) {
  const { row, chosen, hourly, words, onPick } = props;
  const weeks = weeksText(row, words);
  const when = [weeks, aroundText(row, words)].filter(Boolean).join(" · ");
  return (
    <Card
      padding="compact"
      tone={chosen ? "tint" : "default"}
      edge={chosen ? "primary" : "none"}
      className="flex items-center gap-3"
    >
      <div className="flex min-w-0 grow flex-col gap-stack-tight">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <ForecastCellButton {...{ row, chosen, words, onPick }} />
          <ForecastNextHour
            risk={hourly ? row.next_hour : null}
            words={words}
            line={false}
          />
        </div>
        <span className="tabular-nums">
          {weeks === null ? (
            <ForecastNoProjection row={row} words={words} />
          ) : (
            when
          )}
        </span>
        <ForecastNowLimit row={row} words={words} />
      </div>
      <Sparkline
        values={row.trend.points.map((point) => point.value)}
        label={sparkSentence(row, words)}
      />
    </Card>
  );
}
// One cell as a card on a phone (D8 §10): the name and the next-hour pill, "4 weeks · around 15 Dec 2026", now vs limit, the trend.
