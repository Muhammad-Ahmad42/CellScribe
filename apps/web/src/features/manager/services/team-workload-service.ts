import type { FetchContext, WriteOptions } from "@/lib/store";

import type {
  AssigneeList,
  IssueTriage,
  TeamWorkload,
  WorkloadQueuePage,
  WorkloadSort,
} from "../schemas/team-workload-schema";

export interface TeamWorkloadService {
  get(
    workspaceId: string,
    sort: WorkloadSort,
    context?: FetchContext,
  ): Promise<TeamWorkload>;
  queue(
    workspaceId: string,
    person: string,
    context?: FetchContext,
  ): Promise<WorkloadQueuePage>;
  assignees(workspaceId: string): Promise<AssigneeList>;
  reassign(
    workspaceId: string,
    issueId: string,
    assigneeId: string,
    options: WriteOptions,
  ): Promise<IssueTriage>;
  subscribe?(listener: () => void): () => void;
}
// H2's service (H2 §6): the workload read, one person's queue, the assignees, and the reassign PATCH that D2's issue write answers.
