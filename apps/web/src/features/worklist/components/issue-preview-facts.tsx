import { countText, fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { Issue } from "../lib/worklist-types";
import { MissingFigure } from "./missing-figure";
import { NotEnoughDataPill } from "./not-enough-data-pill";

type IssuePreviewFactsProps = { issue: Issue; words: IssuePreviewWords };

function impactOf(issue: Issue, words: IssuePreviewWords) {
  const count = issue.impact_count ?? null;
  const unit = issue.impact_unit ?? null;
  if (count === null || !unit) {
    const reason = issue.missing_reason?.text ?? null;
    return <MissingFigure reason={reason} words={words.shared} />;
  }
  return fillWords(words.shared.impact[unit], { count: countText(count) });
}

export function IssuePreviewFacts({ issue, words }: IssuePreviewFactsProps) {
  const { own, shared } = words;
  const cause = issue.causes[0];
  const values = cause && {
    family: cause.family,
    word: cause.confidence_word,
    pct: cause.confidence_pct,
  };
  return (
    <dl className="flex flex-col gap-2 text-secondary">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-text-muted">{own.likelyCause}</dt>
        <dd className="flex items-center gap-2">
          {values ? (
            <span
              role="img"
              aria-label={fillWords(shared.causeName, {
                ...values,
                word: values.word.toLocaleLowerCase(),
              })}
              className="flex gap-2"
            >
              <span aria-hidden="true" className="font-medium">
                {values.family}
              </span>
              <span aria-hidden="true" className="text-text-muted tabular-nums">
                {fillWords(shared.confidence, values)}
              </span>
            </span>
          ) : (
            <NotEnoughDataPill words={shared} />
          )}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-text-muted">{own.impact}</dt>
        <dd className="tabular-nums">{impactOf(issue, words)}</dd>
      </div>
    </dl>
  );
}
// O16's facts (O16 §4, §8): the likely cause's family with "High · 82%", or Not enough data, and the impact count with its unit.
