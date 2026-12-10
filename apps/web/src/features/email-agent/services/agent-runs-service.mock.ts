import { onMockControlsChanged, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { mockRun, rerunMockRun } from "../mocks/agent-runs-mock-state";
import { fail, REPLY_SOURCE as SOURCE } from "../mocks/reply-problems";
import { notEnough } from "../mocks/run-drafts";
import { runFlavour } from "../mocks/run-variants";
import { resetWalks, subscribeWalks } from "../mocks/run-walks";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { AgentRunsService } from "./agent-runs-service";

export function resetMockRuns() {
  resetWalks();
}

const PARTIAL = {
  files_loaded: 3,
  files_expected: 4,
  load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
};

function read(workspaceId: string, runId: string): AgentRun {
  const run = mockRun(workspaceId, runId);
  const partial = scenarioFor(SOURCE) === "partial" ? PARTIAL : run.partial;
  const draft =
    run.draft && runFlavour().notEnough ? notEnough(run.draft) : run.draft;
  return { ...run, partial, draft };
}

export const agentRunsService: AgentRunsService = {
  getRun: (workspaceId, runId) =>
    runMock(SOURCE, () => read(workspaceId, runId)),
  rerun: (workspaceId, runId, { idempotencyKey }) =>
    runMock(SOURCE, () => {
      if (!idempotencyKey) fail("ifMatchRequired");
      return rerunMockRun(workspaceId, runId, idempotencyKey);
    }),
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener);
    const walks = subscribeWalks(listener);
    return () => {
      controls();
      walks();
    };
  },
};
// The mock agent runs service: a run attempt by ID under the scenario, a run again that makes a new attempt, and the signal.
