import {
  circleCheckGlyph,
  statusUnknownGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { EnergyWords } from "../lib/energy-words";
import type { GuardrailState } from "../schemas/energy-schema";

const LOOK = {
  holds: { tone: "success", icon: circleCheckGlyph },
  at_risk: { tone: "warning", icon: triangleAlertGlyph },
  unknown: { tone: "outline", icon: statusUnknownGlyph },
} as const;

type EnergyGuardrailPillProps = {
  state: GuardrailState;
  words: EnergyWords;
};

export function EnergyGuardrailPill({
  state,
  words,
}: EnergyGuardrailPillProps) {
  return (
    <Pill size="sm" {...LOOK[state]}>
      {words.states[state]}
    </Pill>
  );
}
// A guardrail's state as icon plus word (D13 §8): Holds, At risk or Not measured.
