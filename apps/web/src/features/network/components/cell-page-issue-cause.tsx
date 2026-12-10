import { Confidence } from "@/components/ui/confidence";

import { causeText } from "../lib/cell-page-issue-text";
import type { CellIssue } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageIssueCauseProps = {
  issue: CellIssue;
  words: CellPageWords["issues"];
};

export function CellPageIssueCause({ issue, words }: CellPageIssueCauseProps) {
  const cause = causeText(issue, words);
  if (cause.pct === null || cause.confidence === null) {
    return <span className="text-text-muted">{cause.name}</span>;
  }
  return (
    <span className="flex flex-col gap-1">
      <span>{cause.name}</span>
      <Confidence value={cause.pct}>{cause.confidence}</Confidence>
    </span>
  );
}
// An issue's likely cause in D5's history (D5 §8): its name over its confidence, "High · 82%", or why none is named.
