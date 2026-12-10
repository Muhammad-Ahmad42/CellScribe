import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { JobsWords } from "../lib/jobs-words";

type JobStepProps = { step: string | null; words: JobsWords };

export function JobStep({ step, words }: JobStepProps) {
  if (step) return <>{step}</>;
  return (
    <DeferredTooltip content={words.notStarted} side="bottom">
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        <span aria-hidden="true">{words.dash}</span>
        <VisuallyHidden>{words.notStarted}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A job's step (F4 §8): its name, or a dash that says "Not started" in its tooltip and its accessible name.
