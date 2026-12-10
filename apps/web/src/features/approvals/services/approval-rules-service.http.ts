import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { approvalRulesSchema } from "../schemas/approval-schema";
import type { ApprovalRulesService } from "./approval-rules-service";

export const approvalRulesService: ApprovalRulesService = {
  async getRules(workspaceId) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/approvals/rules`,
    );
    const parsed = approvalRulesSchema.safeParse(response.data);
    if (parsed.success) return parsed.data;
    throw appError("defect", {
      title: "The approval rules answer broke the contract.",
    });
  },
};
// The live approval rules service: GET /v1/workspaces/{ws}/approvals/rules through lib/http, parsed with Zod.
