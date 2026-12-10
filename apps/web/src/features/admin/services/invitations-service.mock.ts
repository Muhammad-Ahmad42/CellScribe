import { runMock } from "@/lib/mock";
import {
  scenarioFor,
  subscribeMockControls,
  variantFor,
} from "@/lib/mock/controls";

import { invitationsEmpty } from "../mocks/invitations.fixtures";
import {
  mockInvitationPage,
  mockOptions,
  sendMockInvitations,
} from "../mocks/invitations-mock-state";
import type { InvitationsService } from "./invitations-service";

export { resetMockInvitations } from "../mocks/invitations-mock-state";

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

export const invitationsService: InvitationsService = {
  list: (workspaceId, { limit, cursor }) =>
    runMock(SOURCE, () => mockInvitationPage(workspaceId, limit, cursor), {
      empty: invitationsEmpty,
    }),
  getOptions: () => runMock(SOURCE, mockOptions),
  send: (organisationId, body, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      sendMockInvitations(organisationId, body, idempotencyKey),
    ),
  subscribe,
};
// The mock invitations service: one shared mock state behind the list, the options and the send, under the admin scenario.
