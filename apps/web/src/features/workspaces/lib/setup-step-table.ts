import {
  activityGlyph,
  bookOpenCheckGlyph,
  calendarClockGlyph,
  checkGlyph,
  circleGlyph,
  clockGlyph,
  type Glyph,
  mailGlyph,
  mapPinGlyph,
  uploadGlyph,
  userPlusGlyph,
} from "@/components/ui/icons";
import type { PillLook } from "@/components/ui/pill";

import type { SetupStepKey, SetupStepState } from "../schemas/setup-schema";

export const STEP_ICONS: Readonly<Record<SetupStepKey, Glyph>> = {
  connect_data: mailGlyph,
  first_file: uploadGlyph,
  data_health: activityGlyph,
  schedule: calendarClockGlyph,
  action_library: bookOpenCheckGlyph,
  invite_team: userPlusGlyph,
  sites_and_cells: mapPinGlyph,
};

export type ShownState = Exclude<SetupStepState, "unknown">;

export const STATE_PILLS: Readonly<Record<ShownState, PillLook>> = {
  done: { tone: "success", icon: checkGlyph },
  to_do: { tone: "neutral", icon: circleGlyph },
  waiting: { tone: "neutral", icon: clockGlyph },
  skipped: { tone: "outline" },
};

export type OpenWord = "start" | "resume" | "open";

export const OPEN_WORDS: Readonly<Record<SetupStepState, OpenWord>> = {
  to_do: "start",
  waiting: "start",
  skipped: "resume",
  done: "open",
  unknown: "open",
};
// The setup steps' table (B5 §4, §5): each step's icon by key, each state's pill, and what its first button says; the titles are words.
