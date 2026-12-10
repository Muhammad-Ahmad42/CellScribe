import { pathsV1WorkspacesWsMembersGetParametersQueryRoleValues } from "@cellscribe/contracts";

import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  cellMatchesSchema,
  changeOptionsSchema,
  testPlanListSchema,
  testPointListSchema,
  visitPageSchema,
  visitPeopleSchema,
  visitSchema,
} from "../schemas/visits-schema";
import type { VisitsService } from "./visits-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const visitsService: VisitsService = {
  async list(workspaceId, filters, read) {
    const { limit, cursor, ...rest } = filters;
    const response = await http.get<unknown>(`${base(workspaceId)}/visits`, {
      params: { ...rest, limit, cursor },
      signal: read?.signal,
    });
    const parsed = visitPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("visits");
  },
  async plan(workspaceId, body, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/visits`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = visitSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("new visit");
  },
  async assign(workspaceId, visitId, assigneeId, options) {
    const path = `${base(workspaceId)}/visits/${pathSegment(visitId)}`;
    const response = await http.patch<unknown>(
      path,
      { assignee_id: assigneeId },
      { headers: writeHeaders(options) },
    );
    const parsed = visitSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("assigned visit");
  },
  async people(workspaceId, read) {
    const response = await http.get<unknown>(`${base(workspaceId)}/members`, {
      params: {
        role: pathsV1WorkspacesWsMembersGetParametersQueryRoleValues[0],
      },
      signal: read?.signal,
    });
    const parsed = visitPeopleSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("field engineers");
  },
  async plans(workspaceId, read) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/test-plans`,
      {
        signal: read?.signal,
      },
    );
    const parsed = testPlanListSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("test plans");
  },
  async changes(workspaceId, read) {
    const response = await http.get<unknown>(`${base(workspaceId)}/changes`, {
      params: { verdict: "waiting" },
      signal: read?.signal,
    });
    const parsed = changeOptionsSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("changes");
  },
  async points(workspaceId, changeId, cells, read) {
    const path = `${base(workspaceId)}/changes/${pathSegment(changeId)}/test-points`;
    const response = await http.get<unknown>(path, {
      params: { cells: cells.join(",") },
      signal: read?.signal,
    });
    const parsed = testPointListSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("test points");
  },
  async searchCells(workspaceId, query, read) {
    const response = await http.get<unknown>(`${base(workspaceId)}/cells`, {
      params: { q: query, limit: 10 },
      signal: read?.signal,
    });
    const parsed = cellMatchesSchema.safeParse(response.data);
    if (!parsed.success) return broken("cells");
    const data = parsed.data.data.map(({ id, name, site }) => ({
      id,
      name,
      site: site.code,
    }));
    return { data };
  },
};
// The live visits service: GET and POST …/visits, PATCH …/visits/{id} with If-Match, and the plan form's choices, parsed with Zod.
