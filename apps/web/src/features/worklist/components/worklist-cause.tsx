import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Confidence } from "@/components/ui/confidence";

import { fillWords } from "../lib/format-figures";
import type { WorklistRow } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { rowCell } from "../lib/worklist-row-text";
import { NotEnoughDataPill } from "./not-enough-data-pill";

type WorklistCauseProps = { row: WorklistRow; words: WorklistPageWords };

export function WorklistCause({ row, words }: WorklistCauseProps) {
  const { shared, own } = words;
  const cause = row.kind === "issue" ? row.likely_cause : row.cause;
  if (row.cause_state === "not_enough_data") {
    return (
      <DeferredTooltip
        content={fillWords(own.notEnoughTip, { cell: rowCell(row) })}
      >
        <span
          tabIndex={0}
          className="inline-flex rounded-full focus-visible:focus-ring"
        >
          <NotEnoughDataPill words={shared} />
        </span>
      </DeferredTooltip>
    );
  }
  if (!cause) return <span>{shared.dash}</span>;
  const values = {
    family: cause.family,
    pct: cause.confidence_pct,
    word: cause.confidence_word,
  };
  return (
    <span
      role="img"
      aria-label={fillWords(shared.causeName, {
        ...values,
        word: values.word.toLocaleLowerCase(),
      })}
      className="inline-flex max-w-full items-center gap-x-2 @max-trend-column:flex-col @max-trend-column:items-start"
    >
      <span aria-hidden="true" className="truncate font-medium">
        {cause.family}
      </span>
      <Confidence
        value={cause.confidence_pct}
        aria-hidden="true"
        className="max-wide:[&>span:first-child]:hidden"
      >
        <span className="text-text-muted tabular-nums">
          {fillWords(shared.confidence, values)}
        </span>
      </Confidence>
    </span>
  );
}
// D2's Likely cause (D2 §4, §8): the family, the meter and "High · 82%"; Not enough data with its reason, or a dash with no cause.
