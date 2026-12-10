import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  hourglassGlyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";

import type { SessionWords } from "../lib/session-words";
import type { SessionValidation } from "../schemas/field-session-schema";

type VerdictState = SessionValidation["verdict_state"];

const LOOKS: Record<VerdictState, PillLook> = {
  waiting_for_window: { tone: "neutral", icon: clockGlyph },
  checking: { tone: "neutral", icon: hourglassGlyph },
  pass: { tone: "success", icon: circleCheckGlyph },
  fail: { tone: "critical", icon: circleXGlyph },
  not_enough_data: { tone: "outline", icon: statusUnknownGlyph },
};

type SessionVerdictPillProps = {
  state: VerdictState;
  words: SessionWords["validation"]["pills"];
};

export function SessionVerdictPill({ state, words }: SessionVerdictPillProps) {
  return <Pill {...LOOKS[state]}>{words[state]}</Pill>;
}
// The verdict's pill in K14's validation card (K14 §8): waiting, checking, passed, failed or not enough data, an icon and a word.
