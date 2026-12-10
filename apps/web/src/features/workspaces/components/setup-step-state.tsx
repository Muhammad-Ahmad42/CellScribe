import { Pill } from "@/components/ui/pill";

import type { ChecklistWords } from "../lib/setup-checklist-words";
import { STATE_PILLS } from "../lib/setup-step-table";
import { stateLine } from "../lib/setup-step-view";
import type { SetupStep } from "../schemas/setup-schema";

type SetupStepStateProps = {
  step: SetupStep;
  zone: string;
  words: ChecklistWords;
};

export function SetupStepState({ step, zone, words }: SetupStepStateProps) {
  const { state } = step;
  const line = stateLine(step, zone, words);
  return (
    <div className="flex shrink grow-0 basis-approval-why flex-col items-start gap-stack-text text-secondary max-tablet:grow max-tablet:basis-full">
      <span className="text-label tracking-label text-text-muted">
        {words.state}
      </span>
      {state === "unknown" ? (
        <span>{words.dash}</span>
      ) : (
        <Pill {...STATE_PILLS[state]}>{words.states[state]}</Pill>
      )}
      {line ? (
        <span className="text-text-muted tabular-nums">{line}</span>
      ) : null}
    </div>
  );
}
// A step's state block (B5 §4, §8): the Mist label, the pill or a dash when it could not be checked, and one Mist line.
