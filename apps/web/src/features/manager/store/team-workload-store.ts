import type { LiveEventType } from "@/lib/realtime";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  AssigneeList,
  QueueIssue,
  TeamWorkload,
  WorkloadQueuePage,
  WorkloadSort,
} from "../schemas/team-workload-schema";
import { teamWorkloadService } from "../services";

const EVENTS: readonly LiveEventType[] = [
  "approval.requested",
  "approval.decided",
  "issue.created",
  "reset",
];

const isQuiet = (workload: TeamWorkload) =>
  workload.rows.every(
    (row) =>
      row.open_issues === 0 &&
      row.approvals_waiting === 0 &&
      row.notes_waiting === 0,
  );

export function teamWorkloadSource(
  workspaceId: string,
  sort: WorkloadSort,
): ReadSource<TeamWorkload> {
  return {
    key: `manager.workload:${workspaceId}:${sort ?? ""}`,
    events: EVENTS,
    create: () =>
      createResourceStore<TeamWorkload>(
        async ({ signal }) => {
          const data = await teamWorkloadService.get(workspaceId, sort, {
            signal,
          });
          return {
            data,
            stale: data.stale && {
              lastArrivedAt: data.stale.last_file_at,
              expectedBy: data.stale.usual_at,
            },
          };
        },
        { isEmpty: isQuiet, invalidatedBy: teamWorkloadService.subscribe },
      ),
  };
}

export function workloadQueueSource(
  workspaceId: string,
  person: string,
): ReadSource<WorkloadQueuePage> {
  return {
    key: `manager.workload-queue:${workspaceId}:${person}`,
    events: EVENTS,
    create: () =>
      createResourceStore<WorkloadQueuePage>(
        async ({ signal }) => ({
          data: await teamWorkloadService.queue(workspaceId, person, {
            signal,
          }),
        }),
        { isEmpty: () => false, invalidatedBy: teamWorkloadService.subscribe },
      ),
  };
}
export function assigneesSource(workspaceId: string): ReadSource<AssigneeList> {
  return {
    key: `manager.assignees:${workspaceId}`,
    events: [],
    create: () =>
      createResourceStore<AssigneeList>(
        async () => ({
          data: await teamWorkloadService.assignees(workspaceId),
        }),
        { isEmpty: (list) => list.data.length === 0 },
      ),
  };
}

export function reassignIssue(
  store: ResourceStore<WorkloadQueuePage>,
  workspaceId: string,
  issue: QueueIssue,
  assigneeId: string,
) {
  return store.getState().write(
    `reassign:${issue.issue_id}`,
    async (options) => {
      await teamWorkloadService.reassign(
        workspaceId,
        issue.issue_id,
        assigneeId,
        options,
      );
      return null;
    },
    { version: String(issue.triage.version), body: { assigneeId } },
  );
}
// H2's stores (H2 §6): the workload per sort and a person's queue, refreshed on approvals, new issues and reset.
