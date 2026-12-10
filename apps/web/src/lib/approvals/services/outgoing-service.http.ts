import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { outgoingSchema } from "../schemas/outgoing-schema";
import type { OutgoingService } from "./outgoing-service";

export const outgoingService: OutgoingService = {
  async getOutgoing(workspaceId, approvalId, options) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/approvals/${pathSegment(approvalId)}/outgoing`,
      { signal: options?.signal },
    );
    const parsed = outgoingSchema.safeParse(response.data);
    if (!parsed.success) {
      throw appError("defect", {
        title: "The outgoing message answer broke the contract.",
      });
    }
    return parsed.data;
  },
};
// The live outgoing message service: GET /v1/workspaces/{ws}/approvals/{approvalId}/outgoing through lib/http, parsed with Zod.
