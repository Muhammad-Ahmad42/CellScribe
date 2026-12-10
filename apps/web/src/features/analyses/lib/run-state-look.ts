import {
  circleCheckGlyph,
  circleSlashGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  historyGlyph,
} from "@/components/ui/icons";

import type { RunState } from "../schemas/run-schema";

export type PillKey =
  "running" | "stopping" | "done" | "failed" | "cancelled" | "replaced";

type Tone = "neutral" | "success" | "critical" | "outline";

export type StateLook = { key: PillKey; tone: Tone; icon: Glyph };

const LOOKS: Record<PillKey, StateLook> = {
  running: { key: "running", tone: "neutral", icon: clockGlyph },
  stopping: { key: "stopping", tone: "neutral", icon: clockGlyph },
  done: { key: "done", tone: "success", icon: circleCheckGlyph },
  failed: { key: "failed", tone: "critical", icon: circleXGlyph },
  cancelled: { key: "cancelled", tone: "outline", icon: circleSlashGlyph },
  replaced: { key: "replaced", tone: "outline", icon: historyGlyph },
};

const KEYS: Record<RunState, PillKey> = {
  queued: "running",
  running: "running",
  stopping: "stopping",
  done: "done",
  failed: "failed",
  cancelled: "cancelled",
  superseded: "replaced",
};

export const stateLook = (state: RunState): StateLook => LOOKS[KEYS[state]];

export const isRunning = (state: RunState) => KEYS[state] === "running";

export const endsAtResults = (state: RunState) =>
  state === "done" || state === "superseded";
// The pill of each run state (E1 §8, E5 §8): its tone, its icon and the word's key; a queued run reads as running.
