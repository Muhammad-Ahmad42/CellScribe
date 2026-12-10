import { onMockControlsChanged, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import {
  assignMockAdmin,
  mockPartialPage,
  mockStalePage,
  mockWorkspacePage,
} from "../mocks/organisation-workspaces-mock-state";
import type { OrganisationWorkspacesService } from "./organisation-workspaces-service";

export { resetMockOrganisationWorkspaces } from "../mocks/organisation-workspaces-mock-state";

const SOURCE = "workspaces";

function pageFor(organisationId: string, cursor?: string | null) {
  const scenario = scenarioFor(SOURCE);
  if (scenario === "stale") return mockStalePage(organisationId);
  if (scenario === "partial") return mockPartialPage(organisationId);
  return mockWorkspacePage(organisationId, cursor);
}

export const organisationWorkspacesService: OrganisationWorkspacesService = {
  listWorkspaces: (organisationId, cursor) =>
    runMock(SOURCE, () => pageFor(organisationId, cursor), {
      empty: { data: [], next_cursor: null },
    }),
  assignMeAdmin: (organisationId, workspaceId, userId, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      assignMockAdmin(organisationId, workspaceId, userId, idempotencyKey),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock organisation workspaces service: I1's list and the admin assignment, under the workspaces scenario and its variants.
