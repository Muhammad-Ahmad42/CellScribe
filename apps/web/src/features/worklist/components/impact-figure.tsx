import { countText } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { MissingFigure } from "./missing-figure";

type Count = Issue["impact"]["failed"];

const LOOK = "text-figure-lg";

export function Figure({ count, words }: { count: Count; words: IssueWords }) {
  return count.value === null ? (
    <MissingFigure
      className={LOOK}
      reason={count.missing_reason}
      words={words.shared}
    />
  ) : (
    <span className={`${LOOK} tabular-nums`}>{countText(count.value)}</span>
  );
}
// One impact count (D4 §6; N14): the figure, or a dash with its reason when the source has no counters, never 0.
