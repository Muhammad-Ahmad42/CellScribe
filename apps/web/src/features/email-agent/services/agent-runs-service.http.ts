import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  agentRunSchema,
  rerunAcceptedSchema,
} from "../schemas/agent-run-schema";
import type { AgentRunsService } from "./agent-runs-service";

const base = (workspaceId: string, runId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/agent-runs/${pathSegment(runId)}`;

function broke(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const agentRunsService: AgentRunsService = {
  async getRun(workspaceId, runId, options) {
    const response = await http.get<unknown>(base(workspaceId, runId), {
      signal: options?.signal,
    });
    const result = agentRunSchema.safeParse(response.data);
    return result.success ? result.data : broke("run");
  },
  async rerun(workspaceId, runId, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId, runId)}/rerun`,
      undefined,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const result = rerunAcceptedSchema.safeParse(response.data);
    return result.success ? result.data : broke("run again");
  },
};
// The live agent runs service: GET …/agent-runs/{id} and POST …/rerun with its Idempotency-Key, each answer parsed with Zod.
