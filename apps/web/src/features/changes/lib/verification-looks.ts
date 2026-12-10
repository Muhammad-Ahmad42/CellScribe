import {
  checkGlyph,
  circleCheckGlyph,
  circleDotGlyph,
  clockGlyph,
  type Glyph,
  octagonAlertGlyph,
  rotateCwGlyph,
  statusUnknownGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import type {
  ChangeVerdictState,
  VerificationResult,
} from "./verification-types";

type Look = {
  tone: "critical" | "warning" | "success" | "neutral" | "primary" | "outline";
  icon: Glyph;
};

export const RESULT_LOOK: Readonly<Record<VerificationResult, Look>> = {
  improved: { tone: "success", icon: checkGlyph },
  held: { tone: "neutral", icon: circleDotGlyph },
  worse_within_tolerance: { tone: "warning", icon: triangleAlertGlyph },
  worse_beyond_tolerance: { tone: "critical", icon: octagonAlertGlyph },
  not_enough_data: { tone: "outline", icon: statusUnknownGlyph },
};

export const STATE_LOOK: Readonly<Record<ChangeVerdictState, Look>> = {
  waiting_for_window: { tone: "neutral", icon: clockGlyph },
  checking: { tone: "primary", icon: rotateCwGlyph },
  pass: { tone: "success", icon: circleCheckGlyph },
  fail: { tone: "critical", icon: octagonAlertGlyph },
  not_enough_data: { tone: "outline", icon: statusUnknownGlyph },
};

export const RESULT_TEXT: Readonly<Record<VerificationResult, string>> = {
  improved: "text-success",
  held: "text-text-muted",
  worse_within_tolerance: "text-warning",
  worse_beyond_tolerance: "text-critical",
  not_enough_data: "text-text-muted",
};
// D10's status looks (D10 §8, Q3): each result and verdict state as a tone with its icon, never by colour alone.
