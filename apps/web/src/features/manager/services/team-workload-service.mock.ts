import { appError } from "@/lib/errors";
import { problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import {
  MANAGER_SOURCE,
  subscribeManagerMock,
} from "../mocks/manager-overview-subscribe";
import { mayTriage } from "../mocks/team-workload-access";
import { PEOPLE, UNASSIGNED } from "../mocks/team-workload-issues.fixtures";
import { issueById, moveIssue, versionOf } from "../mocks/team-workload-memory";
import { queueOf } from "../mocks/team-workload-queue";
import { sortWorkload } from "../mocks/team-workload-sort";
import {
  conflictProblem,
  queueFailure,
  reassignFailure,
  workloadFailure,
} from "../mocks/team-workload-variants";
import { workloadFixtures } from "../mocks/team-workload.fixtures";
import type { IssueTriage } from "../schemas/team-workload-schema";
import type { TeamWorkloadService } from "./team-workload-service";

const kept = createMockIdempotency<IssueTriage>();

function reassigned(
  issueId: string,
  assigneeId: string,
  ifMatch: string | null,
) {
  const issue = issueById(issueId);
  const person = PEOPLE.find((one) => one.id === assigneeId);
  if (!issue || !person) throw appError("not_found", { status: 404 });
  if (!mayTriage()) throw structuredClone(problemFixtures.forbidden);
  if (ifMatch !== String(versionOf(issueId))) {
    throw structuredClone({ ...conflictProblem, status: 412 });
  }
  const version = moveIssue(issueId, assigneeId);
  return {
    issue_id: issueId,
    state: "assigned",
    assignee: person,
    dismiss_reason: null,
    version,
    allowed_actions: ["assign", "watch"],
    withheld_actions: [],
  } satisfies IssueTriage;
}

function failed(error: ReturnType<typeof workloadFailure>) {
  if (error) throw structuredClone(error);
}

export const teamWorkloadService: TeamWorkloadService = {
  get: (_workspaceId, sort) => {
    const variant = variantFor(MANAGER_SOURCE);
    return runMock(
      MANAGER_SOURCE,
      () => {
        failed(workloadFailure(variant));
        return variant === "workloadNoDecisions"
          ? workloadFixtures.noDecisions()
          : workloadFixtures.northRegion();
      },
      {
        empty: workloadFixtures.empty(),
        partial: workloadFixtures.partial(),
        stale: workloadFixtures.stale(),
      },
    ).then((workload) => sortWorkload(workload, sort));
  },
  queue: (_workspaceId, person) =>
    runMock(MANAGER_SOURCE, () => {
      failed(queueFailure(variantFor(MANAGER_SOURCE)));
      const known =
        person === UNASSIGNED || PEOPLE.some((p) => p.id === person);
      if (!known) throw appError("not_found", { status: 404 });
      return queueOf(person);
    }),
  assignees: () =>
    runMock(MANAGER_SOURCE, () => ({
      data: PEOPLE.map((person) => ({ ...person })),
      truncated: false,
    })),
  reassign: (_workspaceId, issueId, assigneeId, options) =>
    runMock(MANAGER_SOURCE, () => {
      failed(reassignFailure(variantFor(MANAGER_SOURCE)));
      return kept.run(options.idempotencyKey, { issueId, assigneeId }, () =>
        reassigned(issueId, assigneeId, options.ifMatch),
      );
    }),
  subscribe: subscribeManagerMock,
};
// The mock team workload service: the workload counted from the issues each person holds, their queues, and reassigns kept in memory.
