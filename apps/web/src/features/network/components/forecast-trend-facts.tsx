import { fillTemplate } from "@/lib/format";

import { changeFigure, figureText, reasonText } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastDash } from "./forecast-dash";
import { ForecastNextHour } from "./forecast-next-hour";

type ForecastTrendFactsProps = {
  row: Forecast;
  hourly: boolean;
  words: ForecastWords;
};

export function ForecastTrendFacts({
  row,
  hourly,
  words,
}: ForecastTrendFactsProps) {
  const { card, dash } = words;
  const unit = row.kpi.unit;
  const missing = <ForecastDash dash={dash} reason={reasonText(row, words)} />;
  const change = changeFigure(row);
  const pairs = [
    { label: card.now, value: figureText(row.now, unit) ?? missing },
    { label: card.limit, value: figureText(row.limit, unit) ?? dash },
    {
      label: card.change,
      value: change ? fillTemplate(card.changeValue, { change }) : missing,
    },
    {
      label: card.nextHour,
      value: (
        <ForecastNextHour risk={hourly ? row.next_hour : null} words={words} />
      ),
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {pairs.map(({ label, value }) => (
        <div key={label} className="flex min-w-0 flex-col gap-stack-tight">
          <dt className="text-meta text-text-muted">{label}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
// The trend card's four pairs (D8 §4): Now, Limit, Change a week and Next hour, each figure with its unit or a dash with its reason.
