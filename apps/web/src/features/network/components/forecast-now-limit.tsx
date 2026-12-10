import { figureText, reasonText } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastDash } from "./forecast-dash";

type ForecastNowLimitProps = { row: Forecast; words: ForecastWords };

export function ForecastNowLimit({ row, words }: ForecastNowLimitProps) {
  const now = figureText(row.now, row.kpi.unit);
  const limit = figureText(row.limit, row.kpi.unit) ?? words.dash;
  if (now === null) {
    return <ForecastDash dash={words.dash} reason={reasonText(row, words)} />;
  }
  return (
    <span className="tabular-nums">
      {now} <span className="text-text-muted">{words.vs}</span> {limit}
    </span>
  );
}
// D8's "38 Mbps vs 30 Mbps" (D8 §6): the latest value and the limit, the "vs" in Mist; a dash with its reason when unknown.
