import { statusWaitingGlyph } from "@/components/ui/icons";
import { TimelineStep } from "@/components/ui/timeline-step";

import { stepLabel } from "../lib/reply-step-text";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply, ReplyStep } from "../schemas/reply-schema";
import { StepTime } from "./step-time";

type ReleaseStepProps = {
  step: ReplyStep;
  reply: Reply;
  words: ReplyWords;
  zone: string;
  now: number;
};

const LOOK = {
  done: { state: "done" },
  current: { state: "current", icon: statusWaitingGlyph },
  to_do: { state: "waiting", icon: null },
  failed: { state: "failed" },
  stopped: { state: "stopped" },
} as const satisfies Record<ReplyStep["state"], object>;

export function ReleaseStep(props: ReleaseStepProps) {
  const { step, reply, words, zone, now } = props;
  const label = stepLabel(step, reply, words.release);
  const look = { ...LOOK[step.state], stateLabel: words.release[step.state] };
  if (step.state === "to_do") {
    return (
      <TimelineStep {...look}>
        <span className="text-text-muted">{label}</span>
      </TimelineStep>
    );
  }
  return (
    <TimelineStep {...look}>
      <span className="flex flex-col">
        <span>
          <span className="font-medium">{label}</span>{" "}
          <StepTime step={step} words={words} zone={zone} now={now} />
        </span>
        {step.line ? (
          <span className="text-text-muted">{step.line}</span>
        ) : null}
      </span>
    </TimelineStep>
  );
}
// One step of F5's release (F5 §4.1, §12): its state as an icon and a word, its title, its time and its line.
