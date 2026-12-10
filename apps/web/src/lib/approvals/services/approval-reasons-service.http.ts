import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { approvalReasonsSchema } from "../schemas/approval-reasons-schema";
import type { ApprovalReasonsService } from "./approval-reasons-service";

export const approvalReasonsService: ApprovalReasonsService = {
  async listReasons(workspaceId) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/approvals/reasons`,
    );
    const parsed = approvalReasonsSchema.safeParse(response.data);
    if (!parsed.success) {
      throw appError("defect", {
        title: "The approval reasons answer broke the contract.",
      });
    }
    return parsed.data;
  },
};
// The live approval reasons service: GET /v1/workspaces/{ws}/approvals/reasons through lib/http, parsed with Zod.
