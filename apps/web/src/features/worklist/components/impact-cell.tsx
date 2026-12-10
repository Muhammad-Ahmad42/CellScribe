import { impactText } from "../lib/impact-text";
import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { MissingFigure } from "./missing-figure";

type ImpactCellProps = { row: IssueRow; words: RunIssuesWords };

export function ImpactCell({ row, words }: ImpactCellProps) {
  const text = impactText(row, words.shared);
  return text ? (
    <>{text}</>
  ) : (
    <MissingFigure reason={row.missing_reason} words={words.shared} />
  );
}
// E6's impact (E6 §6; N14): a count with its word, never the score, or a dash with the row's reason.
