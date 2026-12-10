import type { AnalysesWords } from "../lib/analyses-words";
import { outcomeOf } from "../lib/load-view";
import type { LoadSummary } from "../schemas/load-schema";

type LoadOutcomeProps = {
  load: LoadSummary;
  words: AnalysesWords["load"];
};

export function LoadOutcome({ load, words }: LoadOutcomeProps) {
  const outcome = outcomeOf(load, words);
  if (outcome.kind === "line") return <span>{outcome.text}</span>;
  const { separator } = words;
  return (
    <span className="tabular-nums">
      {outcome.total}
      {outcome.critical ? separator : null}
      {outcome.critical ? (
        <span className="font-medium text-critical">{outcome.critical}</span>
      ) : null}
      {outcome.major ? separator : null}
      {outcome.major ? (
        <span className="font-medium text-warning">{outcome.major}</span>
      ) : null}
    </span>
  );
}
// The load card's third line: "31 issues · 4 critical · 11 major" with each severity as a coloured word, or the run's state line.
