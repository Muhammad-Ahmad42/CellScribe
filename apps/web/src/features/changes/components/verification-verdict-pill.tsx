import { Pill } from "@/components/ui/pill";

import { STATE_LOOK } from "../lib/verification-looks";
import type { ChangeVerdictState } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationVerdictPillProps = {
  state: ChangeVerdictState | null;
  words: VerificationWords;
  ground?: boolean;
};

export function VerificationVerdictPill({
  state,
  words,
  ground,
}: VerificationVerdictPillProps) {
  if (!state) return null;
  const look = STATE_LOOK[state];
  return (
    <Pill tone={look.tone} icon={look.icon} ground={ground}>
      {words.states[state]}
    </Pill>
  );
}
// The verdict's pill (D10 §8): waiting for the window, checking, passed, failed or not enough data, with its icon.
