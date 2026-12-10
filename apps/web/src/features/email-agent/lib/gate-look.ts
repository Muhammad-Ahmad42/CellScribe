import {
  checkGlyph,
  circleXGlyph,
  type Glyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";

type GateState = "passed" | "failed" | "not_checked";
type Look = { tone: "neutral" | "critical" | "outline"; icon: Glyph };

const LOOKS: Readonly<Record<GateState, Look>> = {
  passed: { tone: "neutral", icon: checkGlyph },
  failed: { tone: "critical", icon: circleXGlyph },
  not_checked: { tone: "outline", icon: statusUnknownGlyph },
};

export const gateLook = (state: GateState): Look => LOOKS[state];
// How a gate check's pill looks by its state, passed, failed or not checked, as F5 draws them (F8 §4.2).
