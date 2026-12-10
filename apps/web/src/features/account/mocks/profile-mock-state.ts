import { problemFixtures } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { buildMe } from "@/lib/session/mocks/build-me";
import {
  mockProfileVersion,
  resetMockProfile,
  setMockProfileName,
} from "@/lib/session/mocks/mock-profile";

import { passwordReturnHref } from "../lib/password-href";
import type { ProfileUpdate } from "../schemas/profile-schema";
import type { ProfileRead } from "../services/profile-service";
import { ACCOUNT_SOURCE } from "./mock-credentials";
import { keycloakReturn, profileFixtures } from "./profile.fixtures";

const idempotency = createMockIdempotency<ProfileRead>();

const FAILURES = {
  profileSaveInvalid: profileFixtures.invalidName,
  profileSaveError: problemFixtures.unavailable,
  profileSaveTimeout: problemFixtures.timeout,
  profileSaveRateLimited: problemFixtures.rateLimited,
  profileSaveForbidden: problemFixtures.forbidden,
} as const;

const etag = () => `"${mockProfileVersion()}"`;

export function mockProfile(): ProfileRead {
  const { rolePreset, workspaceId, release } = getMockControls();
  const { user } = buildMe({ preset: rolePreset, workspaceId, release });
  return { user, version: etag() };
}

function forcedFailure() {
  const variant = variantFor(ACCOUNT_SOURCE) ?? "";
  const failure = FAILURES[variant as keyof typeof FAILURES];
  if (failure) throw structuredClone(failure);
}

export function saveMockProfile(
  body: ProfileUpdate,
  key: string,
  ifMatch: string | null,
): ProfileRead {
  forcedFailure();
  return idempotency.run(key, body, () => {
    if (ifMatch !== etag()) throw structuredClone(profileFixtures.changed);
    setMockProfileName(body.display_name);
    return mockProfile();
  });
}

export function mockPasswordStart(returnTo: string): string {
  const variant = variantFor(ACCOUNT_SOURCE);
  if (variant === "passwordStartFails") {
    throw structuredClone(problemFixtures.unavailable);
  }
  const status =
    variant === "passwordCancelled"
      ? keycloakReturn.cancelled
      : keycloakReturn.success;
  return passwordReturnHref(returnTo, status);
}

export function resetMockProfileState(): void {
  idempotency.reset();
  resetMockProfile();
}
// Mock only: the person /v1/me names, the name saved with If-Match and its key, the failures the toolbar forces, Keycloak's return.
