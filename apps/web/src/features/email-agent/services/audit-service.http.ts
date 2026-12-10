import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { auditPageSchema } from "../schemas/run-audit-schema";
import type { AuditService } from "./audit-service";

const LIMIT = 5;

export const auditService: AuditService = {
  async listForRun(workspaceId, runId, options) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/audit`,
      {
        params: { actor: `agent:${runId}`, limit: LIMIT },
        signal: options?.signal,
      },
    );
    const result = auditPageSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw appError("defect", { title: "The audit answer broke the contract." });
  },
};
// The live audit service: GET …/audit?actor=agent:{runId}&limit=5, the answer parsed with Zod.
