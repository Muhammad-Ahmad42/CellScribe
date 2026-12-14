import { http, pathSegment, writeHeaders } from "@/lib/http";

import type { CauseLabel, Issue, IssuePage } from "../lib/worklist-types";
import { causeLabelSchema, issueSchema } from "../schemas/issue-schema";
import { issuePageSchema } from "../schemas/issue-row-schema";
import { parsed, queryOf, workspacePath } from "./http-parse";
import type { IssuesService } from "./issues-service";

export const issuesService: IssuesService = {
  async getIssue(workspaceId, issueId) {
    const path = workspacePath(workspaceId, `/issues/${pathSegment(issueId)}`);
    const response = await http.get<unknown>(path);
    return parsed<Issue>(issueSchema, response.data, "issue");
  },
  async listIssues(workspaceId, query) {
    const params = queryOf({
      day: query.day,
      run_id: query.runId,
      severity: query.severity,
      group: query.group,
      one_per_episode: query.onePerEpisode || null,
      limit: query.limit,
      cursor: query.cursor,
    });
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/issues"),
      { params },
    );
    return parsed<IssuePage>(issuePageSchema, response.data, "issues");
  },
  async labelCause(workspaceId, issueId, body, options) {
    const path = workspacePath(
      workspaceId,
      `/issues/${pathSegment(issueId)}/labels`,
    );
    const response = await http.post<unknown>(path, body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed<CauseLabel>(causeLabelSchema, response.data, "cause label");
  },
};
// The live issues service: GET /issues/{id}, GET /issues and POST /issues/{id}/labels through lib/http, parsed with Zod.
