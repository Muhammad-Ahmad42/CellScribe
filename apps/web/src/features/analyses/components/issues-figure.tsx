import { fillTemplate } from "@/lib/format";

import type { RowView } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import { RunFigure } from "./run-figure";

type IssuesFigureProps = { row: RowView; words: RunsWords };

const TONES = {
  critical: "text-critical",
  major: "text-warning",
  minor: "text-text-muted",
} as const;

export function IssuesFigure({ row, words }: IssuesFigureProps) {
  const { counts } = row.issues;
  if (!counts) return <RunFigure figure={row.issues} dash={words.dash} />;
  return (
    <span className="flex flex-col items-end">
      <span>{row.issues.text}</span>
      <span className="text-meta text-text-muted">
        {(["critical", "major", "minor"] as const).map((level, index) => (
          <span key={level}>
            {index > 0 ? words.scope.separator : null}
            <span className={TONES[level]}>
              {fillTemplate(words.severity[level], { count: counts[level] })}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
// The issues cell of a run's row (E1 §4): the count over "4 critical · 11 major · 16 minor" in status colours, or its dash and reason.
