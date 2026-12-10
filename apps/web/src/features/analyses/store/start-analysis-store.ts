import { appError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { RunRequest, RunsStarted } from "../schemas/run-command-schema";
import { type RunsService, runsService } from "../services";

export type StartAnalysisStore = ResourceStore<RunsStarted>;

export const START_ANALYSIS_KEY = "analyses.start";

export function createStartAnalysisStore(): StartAnalysisStore {
  return createResourceStore<RunsStarted>(
    async () => {
      throw appError("defect", { title: "A start has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function startAnalysis(
  store: StartAnalysisStore,
  workspaceId: string,
  request: RunRequest,
  service: RunsService = runsService,
) {
  return store.getState().write(
    "start",
    async ({ idempotencyKey }) => ({
      data: await service.startRuns(workspaceId, request, { idempotencyKey }),
    }),
    { version: null, body: request },
  );
}
// E2's start in its registry: one write keyed by its body, so a retry of the same choices after a 5xx sends the same Idempotency-Key.
