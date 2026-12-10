import { figureText, fillWords, oneDecimal } from "../lib/format-figures";
import type { IssueOwnWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";

const GAP_TONE = {
  critical: "text-critical",
  major: "text-warning",
  minor: "text-text-muted",
} as const;

function gapLine(issue: Issue, own: IssueOwnWords): string {
  if (issue.gap === null || issue.value === null || issue.normal === null)
    return "";
  const below = issue.value < issue.normal;
  const rate = issue.kpi.unit === "%";
  const gap = rate
    ? oneDecimal(issue.gap)
    : figureText(issue.gap, issue.kpi.unit);
  const template = rate
    ? below
      ? own.pointsBelow
      : own.pointsAbove
    : below
      ? own.unitBelow
      : own.unitAbove;
  const parts = [fillWords(template, { gap })];
  if (issue.lowest_in_days)
    parts.push(fillWords(own.lowest, { days: issue.lowest_in_days }));
  return parts.join(" · ");
}

export function IssueHeadline({
  issue,
  own,
}: {
  issue: Issue;
  own: IssueOwnWords;
}) {
  const { kpi, band } = issue;
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-stack-tight">
      {issue.value === null ? null : (
        <span className="text-figure-xl tabular-nums">
          {figureText(issue.value, kpi.unit)}
        </span>
      )}
      {issue.normal === null ? null : (
        <span className="text-body tabular-nums">
          {own.vs}{" "}
          <span className="font-semibold">
            {figureText(issue.normal, kpi.unit)}
          </span>{" "}
          {own.normalFor}{" "}
          {band ? (
            <span className="text-text-muted">
              {fillWords(own.range, {
                low: band.low,
                high: figureText(band.high, kpi.unit),
              })}
            </span>
          ) : null}
        </span>
      )}
      <span
        className={`text-secondary-strong tabular-nums ${GAP_TONE[issue.severity]}`}
      >
        {gapLine(issue, own)}
      </span>
    </div>
  );
}
// D4's headline (D4 §4.1): the day's figure, its normal and range, and how far off it is in the severity's colour.
