import { fillWords } from "../lib/format-figures";
import type { LikelyCause } from "../lib/worklist-types";
import type { SharedWords } from "../lib/worklist-words";
import { NotEnoughDataPill } from "./not-enough-data-pill";

type CauseSummaryProps = { cause: LikelyCause | null; words: SharedWords };

export function CauseSummary({ cause, words }: CauseSummaryProps) {
  if (!cause) return <NotEnoughDataPill words={words} />;
  return (
    <span className="inline-flex items-center gap-2 text-secondary whitespace-nowrap">
      <span>{cause.family}</span>
      <span className="text-text-muted tabular-nums">
        {fillWords(words.confidence, {
          word: cause.confidence_word,
          pct: cause.confidence_pct,
        })}
      </span>
    </span>
  );
}
// D1's likely cause: the family, then "High · 82%" in Mist without a meter, or the outline pill "Not enough data".
