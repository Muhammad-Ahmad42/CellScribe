import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  hourglassGlyph,
  mailQuestionGlyph,
  shieldAlertGlyph,
  userRoundGlyph,
} from "@/components/ui/icons";

import type { EmailState } from "../schemas/emails-schema";

type Tone = "neutral" | "success" | "warning" | "critical" | "outline";

export type EmailStateLook = { tone: Tone; icon: Glyph };

const LOOKS: Record<EmailState, EmailStateLook> = {
  processing: { tone: "neutral", icon: hourglassGlyph },
  sent: { tone: "success", icon: circleCheckGlyph },
  waiting: { tone: "neutral", icon: clockGlyph },
  quarantined: { tone: "warning", icon: shieldAlertGlyph },
  failed: { tone: "critical", icon: circleXGlyph },
  asked_sender: { tone: "outline", icon: mailQuestionGlyph },
  handed_over: { tone: "outline", icon: userRoundGlyph },
};

export const emailStateLook = (state: EmailState): EmailStateLook =>
  LOOKS[state];
// The pill of each of the seven email states (F2 §6): its tone and its icon; the word comes from the message file.
