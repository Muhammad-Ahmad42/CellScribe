import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Pill } from "@/components/ui/pill";

import type { EmailStateLook } from "../lib/email-state-look";

type EmailStatePillProps = {
  look: EmailStateLook;
  word: string;
  tip?: string | null;
};

export function EmailStatePill({ look, word, tip }: EmailStatePillProps) {
  const pill = (
    <Pill
      size="sm"
      tone={look.tone}
      icon={look.icon}
      tabIndex={tip ? 0 : undefined}
    >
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
// An email's state as a small pill (F2 §6; shared with F3): its icon and word, with the detail's tooltip on the pill when there is one.
