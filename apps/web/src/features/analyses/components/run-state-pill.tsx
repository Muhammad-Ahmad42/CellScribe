import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Pill } from "@/components/ui/pill";

import type { StateLook } from "../lib/run-state-look";

type RunStatePillProps = {
  look: StateLook;
  word: string;
  tip?: string | null;
};

export function RunStatePill({ look, word, tip }: RunStatePillProps) {
  const pill = (
    <Pill tone={look.tone} icon={look.icon} tabIndex={tip ? 0 : undefined}>
      {word}
    </Pill>
  );
  if (!tip) return pill;
  return (
    <DeferredTooltip content={tip} side="bottom">
      {pill}
    </DeferredTooltip>
  );
}
// A run's state as a pill (E1 §8, E5 §8): its icon and word, with the replaced pill's tooltip naming the later run.
