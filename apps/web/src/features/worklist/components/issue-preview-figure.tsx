import { SeverityPill } from "@/components/ui/severity-pill";

import { fillWords, figureText } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { Issue } from "../lib/worklist-types";

type IssuePreviewFigureProps = { issue: Issue; words: IssuePreviewWords };

export function IssuePreviewFigure({ issue, words }: IssuePreviewFigureProps) {
  const { own, shared } = words;
  const unit = issue.kpi.unit;
  const value = issue.value === null ? null : figureText(issue.value, unit);
  const normal =
    issue.normal === null ? shared.dash : figureText(issue.normal, unit);
  const reason = issue.missing_reason?.text ?? null;
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="flex flex-col">
        {value === null ? (
          <>
            <span aria-hidden="true" className="text-figure-lg">
              {shared.dash}
            </span>
            {reason ? (
              <span className="text-meta text-text-muted">
                {fillWords(shared.noValue, { reason })}
              </span>
            ) : null}
          </>
        ) : (
          <span
            role="img"
            aria-label={fillWords(own.figureName, { value, normal })}
            className="text-figure-lg tabular-nums"
          >
            {value}
          </span>
        )}
        <span
          aria-hidden={value !== null}
          className="text-meta text-text-muted tabular-nums"
        >
          {fillWords(own.normal, { normal })}
        </span>
      </div>
      <SeverityPill severity={issue.severity} words={shared.severity} ground />
    </div>
  );
}
// O16's figure row (O16 §4, §8): the day's value over its normal, or a dash with its reason, and the severity pill at the end.
