import { countText, fillWords } from "./format-figures";
import type { IssueRow } from "./worklist-types";
import type { SharedWords } from "./worklist-words";

export function impactText(row: IssueRow, words: SharedWords): string | null {
  if (row.impact_count === null || !row.impact_unit) return null;
  return fillWords(words.impact[row.impact_unit], {
    count: countText(row.impact_count),
  });
}
// A row's impact as a count with its word (N14), "4,812 failed", or nothing when the source has no counters.
