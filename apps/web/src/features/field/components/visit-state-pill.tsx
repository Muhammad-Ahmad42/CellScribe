import {
  circleCheckGlyph,
  loaderGlyph,
  userPlusGlyph,
  userRoundGlyph,
} from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";

import type { VisitState } from "../schemas/visits-schema";

const LOOK: Record<VisitState, PillLook> = {
  not_assigned: { tone: "neutral", icon: userPlusGlyph },
  assigned: { tone: "neutral", icon: userRoundGlyph },
  in_progress: { tone: "neutral", icon: loaderGlyph },
  done: { tone: "success", icon: circleCheckGlyph },
};

type VisitStatePillProps = { state: VisitState; label: string };

export function VisitStatePill({ state, label }: VisitStatePillProps) {
  return <Pill {...LOOK[state]}>{label}</Pill>;
}
// A visit's state as a pill (K13 §8): an icon and a word, neutral until the visit is done.
