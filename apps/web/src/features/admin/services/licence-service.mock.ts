import { runMock } from "@/lib/mock";

import {
  installMockLicence,
  LICENCE_SOURCE,
  mockLicence,
} from "../mocks/licence-mock-state";
import type { LicenceService } from "./licence-service";

export { resetMockLicence } from "../mocks/licence-mock-state";

export const licenceService: LicenceService = {
  get: () => runMock(LICENCE_SOURCE, () => mockLicence()),
  install: (_organisationId, file, { idempotencyKey }) =>
    runMock(LICENCE_SOURCE, () => installMockLicence(file, idempotencyKey)),
};
// The mock licence service: the read and the install under the admin scenario, on the in-memory licence.
