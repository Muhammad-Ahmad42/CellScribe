import { fillTemplate, formatShortDay } from "@/lib/format";

import type { AgentRun } from "../schemas/agent-run-schema";
import type { RunWords } from "./run-words";

const TEMPLATE = {
  daily: "daily",
  ad_hoc: "adHoc",
  verification: "verification",
} as const;

export function runLabel(
  analysis: NonNullable<AgentRun["analysis_run"]>,
  words: RunWords["analysis"],
): string {
  const day = formatShortDay(analysis.day);
  return fillTemplate(words[TEMPLATE[analysis.kind]], { day });
}
// The label of the analysis a run read (E1's form, F3 §6): "Daily load · 17 Nov".
