import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { Run } from "../schemas/run-schema";
import { type RunsService, runsService } from "../services";
import { staleOf } from "./stale-mark";

export function runSource(
  workspaceId: string,
  runId: string,
  service: RunsService = runsService,
): ReadSource<Run> {
  return {
    key: `analyses.run:${workspaceId}:${runId}`,
    events: ["job.progress", "approval.requested", "approval.decided", "reset"],
    create: () =>
      createResourceStore<Run>(
        async ({ signal }) => {
          const data = await service.getRun(workspaceId, runId, { signal });
          return { data, stale: staleOf(data) };
        },
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}
// One run's store (E6), refreshed while it runs and as approvals on its notes move.
