import { runMock } from "@/lib/mock";

import { createMockWorkspace } from "../mocks/workspace-mock-state";
import type { WorkspaceService } from "./workspace-service";

export { resetMockWorkspaces } from "../mocks/workspace-mock-state";

export const workspaceService: WorkspaceService = {
  createWorkspace: (organisationId, body, { idempotencyKey }) =>
    runMock("workspaces", () =>
      createMockWorkspace(organisationId, body, idempotencyKey),
    ),
};
// The mock workspace service: creates a workspace under its Idempotency-Key, listed by /v1/me afterwards, under the workspaces scenario.
