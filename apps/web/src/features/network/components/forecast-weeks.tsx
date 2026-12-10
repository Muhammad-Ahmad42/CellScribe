import { octagonAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { aroundText, weeksText } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastNoProjection } from "./forecast-no-projection";

type ForecastWeeksProps = { row: Forecast; words: ForecastWords };

export function ForecastWeeks({ row, words }: ForecastWeeksProps) {
  const weeks = weeksText(row, words);
  if (weeks === null) return <ForecastNoProjection row={row} words={words} />;
  const around = aroundText(row, words);
  return (
    <span className="inline-flex flex-col items-end">
      {row.weeks_to_congestion === 0 ? (
        <Pill tone="critical" ground icon={octagonAlertGlyph}>
          {weeks}
        </Pill>
      ) : (
        <span className="font-medium tabular-nums">{weeks}</span>
      )}
      {around ? (
        <span className="text-meta text-text-muted tabular-nums">{around}</span>
      ) : null}
    </span>
  );
}
// D8's weeks to congestion (D8 §8): "4 weeks" over "around 15 Dec 2026", "At its limit" in critical, or no projection with its reason.
