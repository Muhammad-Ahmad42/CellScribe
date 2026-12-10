import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate, formatDayWithYear } from "@/lib/format";

import { figureText, reasonText, weeksText } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";

type ForecastTrendHeadlineProps = { row: Forecast; words: ForecastWords };

function headlineLine(row: Forecast, words: ForecastWords): string {
  const values = {
    kpi: row.kpi.name,
    limit: figureText(row.limit, row.kpi.unit) ?? words.dash,
    date: row.congestion_on ? formatDayWithYear(row.congestion_on) : "",
  };
  const form =
    row.weeks_to_congestion === 0 ? words.card.headlineAt : words.card.headline;
  return fillTemplate(form, values);
}

export function ForecastTrendHeadline({
  row,
  words,
}: ForecastTrendHeadlineProps) {
  const weeks = weeksText(row, words);
  if (row.reason === "not_enough_history") {
    return (
      <div className="flex flex-col items-start gap-2" data-forecast-headline>
        <Pill tone="outline" icon={statusUnknownGlyph}>
          {words.notEnough.title}
        </Pill>
        <span className="text-meta text-text-muted">
          {fillTemplate(words.notEnough.cell, { cell: row.cell.name })}
        </span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-stack-tight" data-forecast-headline>
      <span className="text-figure-lg tabular-nums">{weeks ?? words.dash}</span>
      <span className="text-secondary">
        {weeks === null ? reasonText(row, words) : headlineLine(row, words)}
      </span>
    </div>
  );
}
// The trend card's headline (D8 §4, §8): the weeks in the large figure and the KPI, limit and date; or why there is no projection.
