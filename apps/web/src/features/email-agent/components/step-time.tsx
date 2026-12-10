import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, pluralTemplate, waitingTime } from "@/lib/format";

import { stillWaits } from "../lib/reply-step-text";
import type { ReplyWords } from "../lib/reply-words";
import type { ReplyStep } from "../schemas/reply-schema";
import { ZonedTime } from "./zoned-time";

type StepTimeProps = {
  step: ReplyStep;
  words: ReplyWords;
  zone: string;
  now: number;
};

const LOOK = "text-text-muted tabular-nums";

export function StepTime({ step, words, zone, now }: StepTimeProps) {
  if (!step.at) return null;
  if (!stillWaits(step)) {
    const name = words.release.timeName;
    return <ZonedTime at={step.at} zone={zone} name={name} className={LOOK} />;
  }
  const { unit, count, iso } = waitingTime(step.at, now);
  return (
    <time dateTime={iso} className={LOOK}>
      <span aria-hidden="true">
        {fillTemplate(words.time[unit], { count })}
      </span>
      <VisuallyHidden>
        {pluralTemplate(words.time[`${unit}Long`], count)}
      </VisuallyHidden>
    </time>
  );
}
// A step's time (F5 §6, §12): the clock time with its zone in the name, or how long the current step has waited, read in full.
