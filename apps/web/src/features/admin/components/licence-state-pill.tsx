import {
  circleCheckGlyph,
  clockGlyph,
  octagonAlertGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { LicenceWords } from "../lib/licence-words";
import type { LicenceState } from "../schemas/licence-schema";

const LOOKS = {
  valid: { tone: "success", icon: circleCheckGlyph },
  expiring: { tone: "warning", icon: clockGlyph },
  grace: { tone: "warning", icon: triangleAlertGlyph },
  read_only: { tone: "critical", icon: octagonAlertGlyph },
} as const;

type LicenceStatePillProps = {
  state: LicenceState;
  words: LicenceWords["states"];
};

export function LicenceStatePill({ state, words }: LicenceStatePillProps) {
  const { tone, icon } = LOOKS[state];
  return (
    <Pill tone={tone} icon={icon}>
      {words[state]}
    </Pill>
  );
}
// J19's state (J19 §6): a pill with its icon and word, the API's state shown as given, never worked out here.
