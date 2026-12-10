import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  addMockMembership,
  changeMockRole,
  endMockMembership,
  mockAccessOptions,
  mockCandidates,
  mockMembershipPage,
} from "../mocks/memberships-mock-state";
import type { MembershipsService } from "./memberships-service";

export { resetMockMemberships } from "../mocks/memberships-mock-state";

const SOURCE = "workspaces";
const EMPTY_PAGE = { data: [], next_cursor: null };

export const membershipsService: MembershipsService = {
  list: (organisationId, query) =>
    runMock(SOURCE, () => mockMembershipPage(organisationId, query), {
      empty: EMPTY_PAGE,
    }),
  options: (organisationId) =>
    runMock(SOURCE, () => mockAccessOptions(organisationId)),
  candidates: (organisationId, workspaceId) =>
    runMock(SOURCE, () => mockCandidates(organisationId, workspaceId)),
  add: (organisationId, body, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      addMockMembership(organisationId, body, idempotencyKey),
    ),
  changeRole: (organisationId, membershipId, role, { ifMatch }) =>
    runMock(SOURCE, () =>
      changeMockRole(organisationId, membershipId, role, ifMatch),
    ),
  end: (organisationId, membershipId, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      endMockMembership(organisationId, membershipId, idempotencyKey),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock memberships service: one shared mock state behind I2's list, choices and writes, under the workspaces scenario.
