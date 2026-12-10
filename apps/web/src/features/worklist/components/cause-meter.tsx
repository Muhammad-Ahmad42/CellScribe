import { Confidence } from "@/components/ui/confidence";

import { fillWords } from "../lib/format-figures";
import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { NotEnoughDataPill } from "./not-enough-data-pill";

type CauseMeterProps = {
  row: IssueRow;
  words: RunIssuesWords;
  withWord?: boolean;
};

export function CauseMeter({ row, words, withWord }: CauseMeterProps) {
  const { shared } = words;
  const cause = row.likely_cause;
  if (!cause)
    return <NotEnoughDataPill words={shared} className="self-start" />;
  const word = cause.confidence_word;
  const values = { family: cause.family, pct: cause.confidence_pct };
  return (
    <span
      role="img"
      aria-label={fillWords(shared.causeName, {
        ...values,
        word: word.toLocaleLowerCase(),
      })}
      className="inline-flex items-center gap-2 self-start text-secondary"
    >
      <span aria-hidden="true">{cause.family}</span>
      <Confidence value={cause.confidence_pct} aria-hidden="true">
        <span className="text-text-muted tabular-nums">
          {fillWords(withWord ? shared.confidence : shared.percent, {
            ...values,
            word,
          })}
        </span>
      </Confidence>
    </span>
  );
}
// E6's likely cause (E6 §4, §10): the family, the 44 meter and the percentage, with its word on a phone card; read in full.
