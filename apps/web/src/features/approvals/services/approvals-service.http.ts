import { countSchema } from "@/lib/counts";
import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  approvalPageSchema,
  approvalSchema,
  approvalsSummarySchema,
} from "../schemas/approval-schema";
import type { ApprovalsService } from "./approvals-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/approvals`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const approvalsService: ApprovalsService = {
  async getWaitingCount(workspaceId) {
    const response = await http.get<unknown>(`${base(workspaceId)}/count`);
    const parsed = countSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("approvals count");
  },
  async getSummary(workspaceId) {
    const response = await http.get<unknown>(`${base(workspaceId)}/summary`);
    const parsed = approvalsSummarySchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("approvals summary");
  },
  async list(workspaceId, { view, type, limit, cursor }) {
    const params = {
      view,
      limit,
      ...(type ? { type } : {}),
      ...(cursor ? { cursor } : {}),
    };
    const response = await http.get<unknown>(base(workspaceId), { params });
    const parsed = approvalPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("approvals");
  },
  async decide(workspaceId, approvalId, body, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/${pathSegment(approvalId)}/decision`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = approvalSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("decision");
  },
};
// The live approvals service: the count, the summary, a page of a tab and a decision with its Idempotency-Key, parsed with Zod.
