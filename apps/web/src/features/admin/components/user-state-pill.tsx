import { circleCheckGlyph, circleSlashGlyph } from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";

import type { UserState } from "../schemas/users-schema";

const LOOKS: Record<UserState, PillLook> = {
  active: { tone: "success", icon: circleCheckGlyph },
  deactivated: { tone: "neutral", icon: circleSlashGlyph },
};

type UserStatePillProps = { state: UserState; label: string };

export function UserStatePill({ state, label }: UserStatePillProps) {
  return <Pill {...LOOKS[state]}>{label}</Pill>;
}
// A person's state on J3 (J3 §8): "Active" with a check in green, "Deactivated" with a slashed circle in neutral.
