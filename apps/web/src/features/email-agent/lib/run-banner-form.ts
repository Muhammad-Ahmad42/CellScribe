import type { Glyph } from "@/components/ui/icons";

import type { AgentRun } from "../schemas/agent-run-schema";
import type { RunWords } from "./run-words";
import type { TimedLine } from "./timed-line";

export interface RunBannerForm {
  tone: "info" | "success" | "warning" | "critical";
  icon: Glyph;
  lead: TimedLine;
  rest: TimedLine;
  link: "queue" | "analysis" | null;
}

export interface BannerCtx {
  run: AgentRun;
  words: RunWords;
  you: boolean;
  analysis: string;
}

export const make = (
  tone: RunBannerForm["tone"],
  icon: Glyph,
  lead: TimedLine,
  rest: TimedLine,
  link: RunBannerForm["link"] = null,
): RunBannerForm => ({ tone, icon, lead, rest, link });

export const bannerAt = (run: AgentRun) =>
  run.state_detail.at ?? run.finished_at ?? run.started_at;
// The shape of F3's banner and the small builder its forms share (F3 §8).
