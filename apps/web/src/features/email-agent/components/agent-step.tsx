import { statusWaitingGlyph } from "@/components/ui/icons";
import { TimelineStep } from "@/components/ui/timeline-step";

import type { StepView } from "../lib/run-steps";
import { TimedText } from "./timed-text";

type AgentStepProps = {
  step: StepView;
  zone: string;
  timeName: string;
};

const LOOK = {
  done: { state: "done" },
  current: { state: "current", icon: statusWaitingGlyph },
  waiting: { state: "waiting", icon: null },
  failed: { state: "failed" },
  stopped: { state: "stopped" },
} as const satisfies Record<StepView["look"], object>;

export function AgentStep({ step, zone, timeName }: AgentStepProps) {
  return (
    <TimelineStep {...LOOK[step.look]} stateLabel={step.stateWord}>
      <span className="flex flex-col">
        <span>
          <span className="font-medium">{step.name}</span>{" "}
          <span className="text-text-muted tabular-nums">
            <TimedText line={step.state} zone={zone} name={timeName} />
          </span>
        </span>
        {step.line ? (
          <span className="text-text-muted">{step.line}</span>
        ) : null}
      </span>
    </TimelineStep>
  );
}
// One step of F3's Timeline (F3 §4.1, §8): its dot, its name, its state word with its time, and its second line in Mist.
