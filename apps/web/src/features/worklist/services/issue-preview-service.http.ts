import { http, pathSegment } from "@/lib/http";

import type { Issue } from "../lib/worklist-types";
import { issueSchema } from "../schemas/issue-schema";
import { parsed, workspacePath } from "./http-parse";
import type { IssuePreviewService } from "./issue-preview-service";

export const issuePreviewService: IssuePreviewService = {
  async getPreview(workspaceId, issueId) {
    const response = await http.get<unknown>(
      workspacePath(workspaceId, `/issues/${pathSegment(issueId)}`),
    );
    return parsed<Issue>(issueSchema, response.data, "issue");
  },
};
// The live O16 read: GET /issues/{issueId} through lib/http, parsed with D4's Zod shape.
