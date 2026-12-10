import { fillTemplate, formatClock } from "@/lib/format";

import type { CauseFeedbackWords } from "./cause-feedback-words";
import type { CauseLabel } from "./worklist-types";

export function verdictLine(
  label: CauseLabel | null,
  own: CauseFeedbackWords,
  zone: string,
): string | null {
  if (!label) return null;
  const { verdict } = own;
  const time = formatClock(label.at, zone);
  const mine = {
    accepted: verdict.youAccepted,
    rejected: verdict.youRejected,
    not_sure: verdict.youNotSure,
  };
  const theirs = {
    accepted: verdict.otherAccepted,
    rejected: verdict.otherRejected,
    not_sure: verdict.otherNotSure,
  };
  const template = label.by_you ? mine[label.verdict] : theirs[label.verdict];
  return fillTemplate(template, { name: label.by_name, time });
}

export function againLine(
  label: CauseLabel | null,
  own: CauseFeedbackWords,
  zone: string,
): string | null {
  if (!label?.by_you || label.verdict !== "rejected") return null;
  const time = formatClock(label.at, zone);
  return fillTemplate(own.verdict.again, { time });
}
// O8's verdict lines (O8 §4.1, §8): who gave a verdict and when, and the note that saving again records a new answer.
