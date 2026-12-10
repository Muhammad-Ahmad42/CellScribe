import type { WriteOptions } from "@/lib/store";

import type {
  AgentRun,
  AgentRunRerunAccepted,
} from "../schemas/agent-run-schema";

export interface AgentRunReadOptions {
  signal?: AbortSignal;
}

export interface AgentRunsService {
  getRun(
    workspaceId: string,
    runId: string,
    options?: AgentRunReadOptions,
  ): Promise<AgentRun>;
  rerun(
    workspaceId: string,
    runId: string,
    options: WriteOptions,
  ): Promise<AgentRunRerunAccepted>;
  subscribe?(listener: () => void): () => void;
}
// The agent runs service (F3 §6): read one run attempt, run it again under an Idempotency-Key, and the mock's change signal.
