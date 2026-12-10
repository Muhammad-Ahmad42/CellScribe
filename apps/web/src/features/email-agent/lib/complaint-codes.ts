import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  pencilGlyph,
  searchGlyph,
  statusMinorGlyph,
  statusUnknownGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import type { Complaint } from "../schemas/complaint-schema";

type Tone =
  "neutral" | "primary" | "success" | "warning" | "critical" | "outline";

export interface Look {
  tone: Tone;
  icon: Glyph;
}

export const STATE_LOOKS: Readonly<Record<Complaint["state"], Look>> = {
  checking: { tone: "neutral", icon: searchGlyph },
  needs_reply: { tone: "primary", icon: pencilGlyph },
  waiting_for_approval: { tone: "neutral", icon: clockGlyph },
  returned: { tone: "warning", icon: triangleAlertGlyph },
  sent: { tone: "success", icon: circleCheckGlyph },
  failed: { tone: "critical", icon: circleXGlyph },
};

type Verdict = NonNullable<Complaint["verdict"]>;

export const VERDICT_LOOKS: Readonly<Record<Verdict, Look>> = {
  degraded: { tone: "warning", icon: triangleAlertGlyph },
  outage_restored: { tone: "neutral", icon: statusMinorGlyph },
  normal: { tone: "success", icon: circleCheckGlyph },
  not_enough_data: { tone: "outline", icon: statusUnknownGlyph },
  not_matched: { tone: "outline", icon: statusUnknownGlyph },
};

export const RESULT_LOOKS: Readonly<
  Record<Complaint["cells"][number]["result"], Look>
> = {
  below_normal: { tone: "warning", icon: triangleAlertGlyph },
  outage: { tone: "neutral", icon: statusMinorGlyph },
  normal: { tone: "success", icon: circleCheckGlyph },
  no_data: { tone: "outline", icon: statusUnknownGlyph },
};

export const STEP_ORDER: readonly NonNullable<Complaint["step"]>[] = [
  "matching_place",
  "checking_cells",
  "writing_draft",
  "checking_figures",
];
// F8's codes as looks (F8 §8.1): each state, verdict and cell result as a Pill's tone and icon, and the checking steps in order.
