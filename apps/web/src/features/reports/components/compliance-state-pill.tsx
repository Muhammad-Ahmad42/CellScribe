import { Pill } from "@/components/ui/pill";

import { PACK_PILLS } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePackState } from "../schemas/compliance-pack-schema";

type ComplianceStatePillProps = {
  state: CompliancePackState;
  words: ComplianceWords;
  size?: "sm" | "md";
};

export function ComplianceStatePill({
  state,
  words,
  size,
}: ComplianceStatePillProps) {
  return (
    <Pill {...PACK_PILLS[state]} size={size}>
      {words.states[state]}
    </Pill>
  );
}
// A pack's state pill (G3 §8): an icon and a word, from Generating to Failed, in the list and on the Pack card.
