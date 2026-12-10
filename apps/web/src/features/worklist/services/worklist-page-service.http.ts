import { http, pathSegment, writeHeaders } from "@/lib/http";
import type { WriteOptions } from "@/lib/store";

import type {
  AssigneeList,
  IssueTriage,
  IssueTriageResults,
  WorklistPage,
  WorklistQuery,
} from "../lib/worklist-page-types";
import {
  assigneeListSchema,
  issueTriageSchema,
  triageResultsSchema,
} from "../schemas/triage-schema";
import { worklistPageSchema } from "../schemas/worklist-page-schema";
import { parsed, queryOf, workspacePath } from "./http-parse";
import type { WorklistPageService } from "./worklist-page-service";

const joined = (values: readonly string[]) =>
  values.length ? values.join(",") : null;

const headersOf = (options: WriteOptions) =>
  writeHeaders({
    ...options,
    ifMatch: options.ifMatch ? `"${options.ifMatch}"` : null,
  });

function paramsOf(query: WorklistQuery) {
  return queryOf({
    day: query.day,
    sort: query.sort,
    q: query.q,
    signature: query.signature,
    group: query.group,
    band: joined(query.band),
    severity: joined(query.severity),
    kpi: query.kpi,
    cause: joined(query.cause),
    limit: query.limit,
    cursor: query.cursor,
  });
}

export const worklistPageService: WorklistPageService = {
  async listWorklist(workspaceId, query) {
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/worklist"),
      { params: paramsOf(query) },
    );
    return parsed<WorklistPage>(worklistPageSchema, response.data, "worklist");
  },
  async triageIssues(workspaceId, batch, options) {
    const response = await http.post<unknown>(
      workspacePath(workspaceId, "/issues/triage"),
      batch,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    return parsed<IssueTriageResults>(
      triageResultsSchema,
      response.data,
      "triage",
    );
  },
  async updateTriage(workspaceId, issueId, change, options) {
    const response = await http.patch<unknown>(
      workspacePath(workspaceId, `/issues/${pathSegment(issueId)}`),
      change,
      { headers: headersOf(options) },
    );
    return parsed<IssueTriage>(issueTriageSchema, response.data, "triage");
  },
  async listAssignees(workspaceId) {
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/assignees"),
    );
    return parsed<AssigneeList>(assigneeListSchema, response.data, "assignees");
  },
};
// The live worklist page service: GET /worklist with its lists joined by commas, the triage POST and PATCH, and GET /assignees.
