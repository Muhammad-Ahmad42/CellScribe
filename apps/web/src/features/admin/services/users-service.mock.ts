import { runMock } from "@/lib/mock";
import {
  scenarioFor,
  subscribeMockControls,
  variantFor,
} from "@/lib/mock/controls";

import { usersInvitationsFixtures } from "../mocks/users-invitations.fixtures";
import {
  changeMockInvitation,
  deactivateMockUser,
  mockOrganisationInvitations,
  mockPeople,
  reactivateMockUser,
  readFailure,
} from "../mocks/users-mock-state";
import type { UsersService } from "./users-service";

export { resetMockUsers } from "../mocks/users-mock-state";

const SOURCE = "admin";

const snapshot = () => `${scenarioFor(SOURCE)}|${variantFor(SOURCE) ?? ""}`;

function subscribe(listener: () => void) {
  let last = snapshot();
  return subscribeMockControls(() => {
    const next = snapshot();
    if (next === last) return;
    last = next;
    listener();
  });
}

function pageOf<T>(items: readonly T[], limit: number, cursor: string | null) {
  const start = Number(cursor?.replace("offset-", "") ?? 0) || 0;
  const end = start + limit;
  return {
    data: structuredClone(items.slice(start, end)),
    next_cursor: end < items.length ? `offset-${end}` : null,
    total: items.length,
  };
}

export const usersService: UsersService = {
  listPeople: (_organisationId, { limit, cursor }) =>
    runMock(SOURCE, () => {
      readFailure("people", cursor);
      return pageOf(mockPeople(), limit, cursor);
    }),
  changePerson: (_organisationId, userId, action, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      action === "deactivate"
        ? deactivateMockUser(userId, idempotencyKey)
        : reactivateMockUser(userId, idempotencyKey),
    ),
  listInvitations: (_organisationId, { limit, cursor }) =>
    runMock(
      SOURCE,
      () => {
        readFailure("invitations", cursor);
        return pageOf(mockOrganisationInvitations(), limit, cursor);
      },
      { empty: usersInvitationsFixtures.empty },
    ),
  changeInvitation: (_organisationId, invitationId, action, options) =>
    runMock(SOURCE, () =>
      changeMockInvitation(invitationId, options.idempotencyKey, action),
    ),
  subscribe,
};
// The mock J3 service: one mock state behind both lists and the four writes, under the admin scenario and J3's variants.
