import { onMockControlsChanged, runMock } from "@/lib/mock";

import { AGENT_SETTINGS_SOURCE as SOURCE } from "../mocks/agent-settings-problems";
import { approversFixtures } from "../mocks/approvers.fixtures";
import {
  mockApprovers,
  mockCandidates,
  saveMockApprovers,
} from "../mocks/approvers-mock-state";
import type { ApproversService } from "./approvers-service";

export { resetMockApprovers } from "../mocks/approvers-mock-state";

function nobodyNamed(workspaceId: string) {
  const read = mockApprovers(workspaceId);
  const { groups, complaint_assignees } = approversFixtures.nobodyNamed;
  return { ...read, data: { ...read.data, groups, complaint_assignees } };
}

export const approversService: ApproversService = {
  get: async (workspaceId) =>
    runMock(SOURCE, () => mockApprovers(workspaceId), {
      empty: nobodyNamed(workspaceId),
    }),
  replace: async (workspaceId, body, { idempotencyKey, ifMatch }) =>
    runMock(SOURCE, () =>
      saveMockApprovers(workspaceId, body, idempotencyKey, ifMatch),
    ),
  candidates: async (workspaceId, subject) =>
    runMock(SOURCE, () => mockCandidates(workspaceId, subject)),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock approvers service: North's approvers under the email agent's scenario (empty names nobody), saved in memory.
