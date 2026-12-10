import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { changeProposalSchema } from "../schemas/change-proposal-schema";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import type { ChangeProposalsService } from "./change-proposals-service";

const root = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

export const changeProposalsService: ChangeProposalsService = {
  async get(workspaceId, proposalId) {
    const path = `${root(workspaceId)}/change-proposals/${pathSegment(proposalId)}`;
    const response = await http.get<unknown>(path);
    const parsed = changeProposalSchema.safeParse(response.data);
    if (parsed.success) return parsed.data as ChangeProposal;
    throw appError("defect", {
      title: "The change proposal answer broke the contract.",
    });
  },
  async decide(workspaceId, approvalId, body, options) {
    const path = `${root(workspaceId)}/approvals/${pathSegment(approvalId)}/decision`;
    await http.post<unknown>(path, body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
  },
};
// The live D14 service: GET /change-proposals/{id} parsed with Zod, and the decision with its Idempotency-Key and no If-Match.
