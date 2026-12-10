import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  BRANDING_SOURCE,
  mockBranding,
  removeMockLogo,
  saveMockName,
  uploadMockLogo,
} from "../mocks/branding-mock-state";
import type { BrandingService } from "./branding-service";

export { resetMockBranding } from "../mocks/branding-mock-state";

export const brandingService: BrandingService = {
  get: (workspaceId) =>
    runMock(BRANDING_SOURCE, () => mockBranding(workspaceId)),
  saveName: (workspaceId, body, { idempotencyKey, ifMatch }) =>
    runMock(BRANDING_SOURCE, () =>
      saveMockName(workspaceId, body, idempotencyKey, ifMatch),
    ),
  uploadLogo: (workspaceId, logo, { idempotencyKey, ifMatch }) =>
    runMock(BRANDING_SOURCE, () =>
      uploadMockLogo(workspaceId, logo, idempotencyKey, ifMatch),
    ),
  removeLogo: (workspaceId, { ifMatch }) =>
    runMock(BRANDING_SOURCE, () => removeMockLogo(workspaceId, ifMatch)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock branding service: the read and writes under the admin scenario (slow delays saves too), on the in-memory branding.
