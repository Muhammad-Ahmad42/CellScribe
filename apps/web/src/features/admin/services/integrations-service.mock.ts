import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  connectMock,
  INTEGRATIONS_SOURCE,
  mockIntegrations,
  testMock,
} from "../mocks/integrations-mock-state";
import type { IntegrationsService } from "./integrations-service";

export { resetMockIntegrations } from "../mocks/integrations-mock-state";

export const integrationsService: IntegrationsService = {
  list: (workspaceId) =>
    runMock(INTEGRATIONS_SOURCE, () => mockIntegrations(workspaceId)),
  connect: (workspaceId, body, { idempotencyKey }) =>
    runMock(INTEGRATIONS_SOURCE, () =>
      connectMock(workspaceId, body, idempotencyKey),
    ),
  test: (workspaceId, integrationId) =>
    runMock(INTEGRATIONS_SOURCE, () => testMock(workspaceId, integrationId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock integrations service: the connections and their writes under the admin scenario, on the in-memory list.
