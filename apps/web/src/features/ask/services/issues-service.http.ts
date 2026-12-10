import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { type IssueLabel, issueLabelSchema } from "../schemas/question";
import type { IssuesService } from "./issues-service";

export const issuesService: IssuesService = {
  async getIssueLabel(workspaceId, issueId, options) {
    const path = `/v1/workspaces/${pathSegment(workspaceId)}/issues/${pathSegment(issueId)}`;
    const response = await http.get<unknown>(path, { signal: options?.signal });
    const parsed = issueLabelSchema.safeParse(response.data);
    if (!parsed.success) {
      throw appError("defect", {
        title: "The issue answer broke the contract.",
      });
    }
    return parsed.data as IssueLabel;
  },
};
// The live issues service of D11: GET …/issues/{id} through lib/http, parsed with Zod down to the fields the chip reads.
