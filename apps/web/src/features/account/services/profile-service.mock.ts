import { onMockControlsChanged, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { ACCOUNT_SOURCE } from "../mocks/mock-credentials";
import {
  mockPasswordStart,
  mockProfile,
  saveMockProfile,
} from "../mocks/profile-mock-state";
import type { ProfileService } from "./profile-service";

export { resetMockProfileState } from "../mocks/profile-mock-state";

const readable = () => scenarioFor(ACCOUNT_SOURCE) === "no_permission";

export const profileService: ProfileService = {
  getProfile: () =>
    readable()
      ? Promise.resolve(mockProfile())
      : runMock(ACCOUNT_SOURCE, mockProfile),
  updateProfile: (body, { idempotencyKey, ifMatch }) =>
    runMock(ACCOUNT_SOURCE, () =>
      saveMockProfile(body, idempotencyKey, ifMatch),
    ),
  startPasswordChange: (returnTo) =>
    readable()
      ? Promise.resolve(mockPasswordStart(returnTo))
      : runMock(ACCOUNT_SOURCE, () => mockPasswordStart(returnTo)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock profile service: /v1/me's person under the account scenario (no permission still reads), the save refused 403 there.
