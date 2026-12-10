import { Icon } from "@/components/ui/icon";

import { RESULT_LOOK, RESULT_TEXT } from "../lib/verification-looks";
import { changeText, valueText } from "../lib/verification-text";
import { fill } from "../lib/verification-figures";
import type { VerificationKpi } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationHeadlineProps = {
  row: VerificationKpi;
  words: VerificationWords;
};

export function VerificationHeadline({
  row,
  words,
}: VerificationHeadlineProps) {
  const { beforeAfter } = words;
  const unit = row.kpi.unit;
  const tooFew = row.result === "not_enough_data";
  const line = tooFew
    ? words.tooFew
    : fill(beforeAfter.line, {
        difference: changeText(row.difference, row.difference_unit, words),
        result: words.results[row.result],
      });
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-stack-tight">
      <span className="text-figure-xl tabular-nums">
        {valueText(row.after, unit, words)}
      </span>
      {row.before === null ? null : (
        <span className="text-body tabular-nums">
          {fill(beforeAfter.vs, { before: valueText(row.before, unit, words) })}
        </span>
      )}
      <span
        className={`inline-flex items-center gap-1 text-secondary-strong tabular-nums ${RESULT_TEXT[row.result]}`}
      >
        <Icon glyph={RESULT_LOOK[row.result].icon} size="sm" />
        {line}
      </span>
    </div>
  );
}
// D10's headline (D10 §8): the after figure, its "vs" line, and the change with its result in the result's colour and icon.
