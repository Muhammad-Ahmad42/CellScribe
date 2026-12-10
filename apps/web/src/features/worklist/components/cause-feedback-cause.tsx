import { Confidence } from "@/components/ui/confidence";
import { fillTemplate } from "@/lib/format";

import { causeTitle, confidenceText } from "../lib/cause-choices";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import type { IssueCause } from "../lib/worklist-types";

type CauseFeedbackCauseProps = {
  label: string;
  cause: IssueCause;
  own: CauseFeedbackWords;
};

export function CauseFeedbackCause({
  label,
  cause,
  own,
}: CauseFeedbackCauseProps) {
  const name = fillTemplate(own.confidenceName, {
    word: cause.confidence_word.toLocaleLowerCase(),
    pct: cause.confidence_pct,
  });
  return (
    <div className="flex flex-col gap-stack-tight">
      <span className="text-label text-text-muted">{label}</span>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 max-tablet:flex-col max-tablet:items-start">
        <span className="flex min-w-0 flex-col">
          <span className="font-medium">{causeTitle(cause, own)}</span>
          <span className="text-meta text-text-muted">{cause.line}</span>
        </span>
        <Confidence wide value={cause.confidence_pct}>
          <span aria-hidden="true" className="tabular-nums">
            {confidenceText(cause, own)}
          </span>
          <span className="sr-only">{name}</span>
        </Confidence>
      </div>
    </div>
  );
}
// O8's cause row (O8 §4.1): the cause's name over its line, and the wide confidence "High · 82%".
