import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  type AssigneeList,
  assigneeListSchema,
  type IssueTriage,
  type TeamWorkload,
  teamWorkloadSchema,
  type WorkloadQueuePage,
  workloadQueueSchema,
} from "../schemas/team-workload-schema";
import type { TeamWorkloadService } from "./team-workload-service";

type Parser = { safeParse(data: unknown): { success: boolean } };

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function checked<T>(schema: Parser, data: unknown, what: string): T {
  if (schema.safeParse(data).success) return data as T;
  throw appError("defect", {
    title: `The ${what} answer broke the contract.`,
  });
}

export const teamWorkloadService: TeamWorkloadService = {
  async get(workspaceId, sort, context) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/manager/workload`,
      { params: sort ? { sort } : {}, signal: context?.signal },
    );
    return checked<TeamWorkload>(teamWorkloadSchema, response.data, "workload");
  },
  async queue(workspaceId, person, context) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/manager/workload/${pathSegment(person)}/queue`,
      { params: { limit: 10 }, signal: context?.signal },
    );
    return checked<WorkloadQueuePage>(
      workloadQueueSchema,
      response.data,
      "queue",
    );
  },
  async assignees(workspaceId) {
    const response = await http.get<unknown>(`${base(workspaceId)}/assignees`);
    return checked<AssigneeList>(assigneeListSchema, response.data, "assignees");
  },
  async reassign(workspaceId, issueId, assigneeId, options) {
    const response = await http.patch<unknown>(
      `${base(workspaceId)}/issues/${pathSegment(issueId)}`,
      { state: "assigned", assignee_id: assigneeId, dismiss_reason: null },
      {
        headers: writeHeaders({
          ...options,
          ifMatch: options.ifMatch ? `"${options.ifMatch}"` : null,
        }),
      },
    );
    return response.data as IssueTriage;
  },
};
// The live team workload service: GET the workload and a queue, GET /assignees, and the reassign as D2's PATCH with its If-Match.
