import { TimelineStep } from "@/components/ui/timeline-step";

import { stepId } from "../hooks/use-run-commands";
import type { ProgressWords } from "../lib/progress-words";
import type { StepView } from "../lib/step-view";
import type { Run } from "../schemas/run-schema";
import { StepDetail } from "./step-detail";
import { StepFailure } from "./step-failure";

type RunStepProps = {
  workspaceId: string;
  run: Run;
  step: StepView;
  words: ProgressWords;
  healthHref: string | null;
  onRetry: (key: string) => void;
};

export function RunStep(props: RunStepProps) {
  const { workspaceId, run, step, words, healthHref, onRetry } = props;
  const { failure } = step;
  return (
    <TimelineStep state={step.tone} stateLabel={step.word}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span
          id={stepId(step.key)}
          tabIndex={-1}
          className="font-medium outline-none"
        >
          {step.name}
        </span>
        <span className="text-secondary text-text-muted tabular-nums">
          {step.line}
        </span>
      </div>
      <StepDetail step={step} words={words} healthHref={healthHref} />
      {failure ? (
        <StepFailure
          workspaceId={workspaceId}
          run={run}
          failure={failure}
          words={words}
          onRetry={() => onRetry(step.key)}
        />
      ) : null}
    </TimelineStep>
  );
}
// One step of E5's timeline (E5 §4, §8): its dot, its name, its state line with times, then its figure, warnings or failure.
