import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { recipientListPageSchema } from "../schemas/choices-schema";
import type { RecipientListsService } from "./recipient-lists-service";

export const recipientListsService: RecipientListsService = {
  async listForReports(workspaceId, options) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/recipient-lists`,
      { params: { purpose: "reports" }, signal: options?.signal },
    );
    const parsed = recipientListPageSchema.safeParse(response.data);
    if (parsed.success) return parsed.data;
    throw appError("defect", {
      title: "The recipient lists answer broke the contract.",
    });
  },
};
// The live recipient lists service: GET …/recipient-lists?purpose=reports through lib/http, parsed with Zod.
