import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  API_KEYS_SOURCE,
  createMock,
  mockApiKeys,
  mockScopes,
  revokeMock,
} from "../mocks/api-keys-mock-state";
import type { ApiKeysService } from "./api-keys-service";

export { resetMockApiKeys } from "../mocks/api-keys-mock-state";

export const apiKeysService: ApiKeysService = {
  list: (workspaceId, { limit, cursor }) =>
    runMock(API_KEYS_SOURCE, () => mockApiKeys(workspaceId, limit, cursor)),
  scopes: () => runMock(API_KEYS_SOURCE, () => mockScopes()),
  create: (workspaceId, body, { idempotencyKey }) =>
    runMock(API_KEYS_SOURCE, () =>
      createMock(workspaceId, body, idempotencyKey),
    ),
  revoke: (workspaceId, keyId) =>
    runMock(API_KEYS_SOURCE, () => revokeMock(workspaceId, keyId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock API keys service: a page of keys, the scopes and the writes under the admin scenario; the value comes once.
