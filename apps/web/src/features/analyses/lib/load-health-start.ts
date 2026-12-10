import { hrefFor } from "@/lib/navigation";

import type { RunRequest, RunsStarted } from "../schemas/run-command-schema";
import type { LoadHealth } from "../schemas/load-health-schema";

export const LOAD_START_KEY = "analyses.load-start";

export function startRequestOf(
  load: LoadHealth,
  excluded: readonly number[],
): RunRequest {
  return {
    first_day: load.period.first_day,
    last_day: load.period.last_day,
    cells: { kind: "all" },
    excluded_cell_ids: [...excluded],
    kpi_slots: null,
  };
}

export function opensAfterStart(workspaceId: string, started: RunsStarted) {
  const [only, ...more] = started.runs;
  if (only && more.length === 0) {
    return hrefFor("analyses.progress", { workspaceId, runId: only.id });
  }
  return hrefFor("analyses.list", { workspaceId }, { state: "running" });
}

// E4's start (E4 §7): the request for the load's days with the cells left out, and where the run it made opens.
