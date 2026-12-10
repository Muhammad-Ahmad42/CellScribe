import {
  checkGlyph,
  clockGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";

import type { InvitationState } from "../schemas/invitation-schema";

const LOOKS: Record<InvitationState, PillLook> = {
  waiting: { tone: "neutral", icon: clockGlyph },
  joined: { tone: "success", icon: checkGlyph },
  expired: { tone: "warning", icon: triangleAlertGlyph },
  withdrawn: { tone: "outline" },
};

type InvitationStatePillProps = { state: InvitationState; label: string };

export function InvitationStatePill({
  state,
  label,
}: InvitationStatePillProps) {
  return <Pill {...LOOKS[state]}>{label}</Pill>;
}
// An invitation's state (B6 §8): a pill with an icon and a word; withdrawn is the outline pill.
