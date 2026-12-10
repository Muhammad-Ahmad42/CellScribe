import { hrefFor } from "@/lib/navigation";

import type { AgentRun } from "../schemas/agent-run-schema";
import { runLabel } from "./run-label";
import type { RunWords } from "./run-words";

export function analysisLink(
  run: AgentRun,
  workspaceId: string,
  words: RunWords,
): { href: string; label: string } | null {
  const analysis = run.analysis_run;
  if (!analysis) return null;
  const done = analysis.state === "done" || analysis.state === "superseded";
  const target = done ? "analyses.results" : "analyses.progress";
  return {
    href: hrefFor(target, { workspaceId, runId: analysis.id }),
    label: runLabel(analysis, words.analysis),
  };
}
// Where "Open the analysis" goes (F3 §7): E6 once the analysis is done or replaced, E5 while it runs or after it failed, with its label.
