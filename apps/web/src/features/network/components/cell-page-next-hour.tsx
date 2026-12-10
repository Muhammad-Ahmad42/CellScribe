import { fill } from "../lib/cell-page-figures";
import type { CellForecast } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageCongestion } from "./cell-page-congestion";

type CellPageNextHourProps = {
  row: CellForecast;
  words: CellPageWords;
};

export function CellPageNextHour({ row, words }: CellPageNextHourProps) {
  const own = words.capacity;
  const hour = row.next_hour;
  if (!hour) {
    return (
      <span className="flex flex-col">
        <span aria-hidden="true">{words.dash}</span>
        <span className="text-meta text-text-muted">{own.needsHourly}</span>
      </span>
    );
  }
  return (
    <span className="flex flex-col items-start gap-1">
      <CellPageCongestion state={hour.next} words={own} />
      <span className="text-meta text-text-muted">
        {fill(own.nowState, { state: own[hour.now] })}
      </span>
    </span>
  );
}
// D5's next-hour risk, as D8's (D8 §8): the next hour's state over "now {state}", or a dash with "Needs hourly data" on daily data.
