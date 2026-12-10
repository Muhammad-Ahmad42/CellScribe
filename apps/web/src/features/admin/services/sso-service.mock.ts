import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  mockSso,
  saveMockSso,
  SSO_SOURCE,
  testMockSso,
} from "../mocks/sso-mock-state";
import type { SsoService } from "./sso-service";

export { resetMockSso } from "../mocks/sso-mock-state";

export const ssoService: SsoService = {
  get: (organisationId) => runMock(SSO_SOURCE, () => mockSso(organisationId)),
  save: (organisationId, body, { idempotencyKey, ifMatch }) =>
    runMock(SSO_SOURCE, () =>
      saveMockSso(organisationId, body, idempotencyKey, ifMatch),
    ),
  test: (organisationId, body, { idempotencyKey }) =>
    runMock(SSO_SOURCE, () =>
      testMockSso(organisationId, body, idempotencyKey),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock single sign-on service: the read, the save and the test under the admin scenario, on the in-memory settings.
