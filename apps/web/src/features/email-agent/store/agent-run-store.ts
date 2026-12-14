import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { AgentRun } from "../schemas/agent-run-schema";
import { agentRunsService } from "../services";

export type AgentRunStore = ResourceStore<AgentRun>;

const pointers = new WeakMap<AgentRunStore, { id: string }>();

export const runPointer = (store: AgentRunStore) => pointers.get(store);

export function agentRunSource(
  workspaceId: string,
  emailId: string,
  runId: string,
): ReadSource<AgentRun> {
  return {
    key: `emailAgent.run:${workspaceId}:${emailId}`,
    events: [
      "approval.requested",
      "approval.decided",
      "reply.updated",
      "agent_run.updated",
      "reset",
    ],
    create: () => {
      const latest = { id: runId };
      const store = createResourceStore<AgentRun>(
        async ({ signal }) => ({
          data: await agentRunsService.getRun(workspaceId, latest.id, {
            signal,
          }),
        }),
        { isEmpty: () => false, invalidatedBy: agentRunsService.subscribe },
      );
      pointers.set(store, latest);
      return store;
    },
  };
}
// F3's run read (F3 §6): the latest attempt of one email's run, its ID followed on to the new attempt after a run again.
