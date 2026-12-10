import { HealthRing } from "@/components/data-viz/health-ring";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import { dashReason, figuresOf } from "../lib/load-health-view";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";
import { DataHealthFigure } from "./data-health-figure";

type DataHealthSummaryProps = { load: LoadHealth; words: LoadHealthWords };

export function DataHealthSummary({ load, words }: DataHealthSummaryProps) {
  const { summary } = words;
  const score = load.health_score;
  const reason = dashReason(load, words);
  const label = score === null ? reason : fillTemplate(summary.ring, { score });
  return (
    <Card
      padding="side"
      className="flex items-center gap-6 max-tablet:flex-col max-tablet:items-start"
    >
      <HealthRing score={score} missing={summary.dash} label={label} reveal />
      <dl
        aria-label={summary.title}
        className="grid min-w-0 flex-1 grid-cols-3 gap-x-6 gap-y-3 max-tablet:w-full max-tablet:grid-cols-2"
      >
        {figuresOf(load, words).map((figure) => (
          <DataHealthFigure
            key={figure.key}
            figure={figure}
            reason={reason}
            dash={summary.dash}
          />
        ))}
      </dl>
    </Card>
  );
}
// E4's summary card (E4 §4): the ring with the score beside the six figures, as the Cards board draws "Data health".
