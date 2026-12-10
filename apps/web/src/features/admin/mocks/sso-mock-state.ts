import { now } from "@/lib/clock";
import type { AppError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  SsoSettings,
  SsoSettingsUpdate,
  SsoTest,
  SsoTestRequest,
} from "../schemas/sso-schema";
import type { SsoRead } from "../services/sso-service";
import { ssoFixtures, ssoProblems } from "./sso.fixtures";

export const SSO_SOURCE = "admin";

const SAVE_FAILURES: Readonly<Record<string, AppError>> = {
  ssoMfaRequired: ssoProblems.mfaRequired,
  ssoNotTested: ssoProblems.notTested,
  ssoChanged: ssoProblems.changed,
  ssoSaveInvalid: ssoProblems.invalidAddress,
  ssoSaveError: problemFixtures.unavailable,
  ssoSaveRateLimited: problemFixtures.rateLimited,
};

const saved = new Map<string, SsoSettings>();
const tested: { signature: string | null; last: SsoTest | null } = {
  signature: null,
  last: null,
};
const saves = createMockIdempotency<SsoRead>();
const tests = createMockIdempotency<SsoTest>();

const variant = () => variantFor(SSO_SOURCE) ?? "";
const fail = (error: AppError): never => {
  throw structuredClone(error);
};

const signatureOf = (values: {
  protocol: SsoTestRequest["protocol"];
  provider_url: string | null;
  client_id: string | null;
}) => [values.protocol, values.provider_url, values.client_id].join("|");

function stored(organisationId: string): SsoSettings {
  const held = saved.get(organisationId);
  if (held) return held;
  if (scenarioFor(SSO_SOURCE) === "empty") return ssoFixtures.notConfigured;
  if (variant() === "ssoLastTestFailed") return ssoFixtures.lastTestFailed;
  return ssoFixtures.configured;
}

const answer = (settings: SsoSettings): SsoRead => ({
  settings: structuredClone(settings),
  version: `"${settings.version}"`,
});

export const mockSso = (organisationId: string): SsoRead =>
  answer(stored(organisationId));

export function testMockSso(
  organisationId: string,
  body: SsoTestRequest,
  key: string,
): SsoTest {
  return tests.run(key, body, () => {
    if (variant() === "ssoTestTimeout") fail(problemFixtures.timeout);
    const refused = variant() === "ssoTestFails";
    const at = new Date(now()).toISOString();
    const result = refused
      ? { ...ssoFixtures.testFailed, tested_at: at }
      : { ...ssoFixtures.testPassed, tested_at: at };
    if (!refused) {
      tested.signature = signatureOf(body);
      tested.last = result;
    }
    const current = stored(organisationId);
    if (signatureOf(body) === signatureOf(current)) {
      saved.set(organisationId, { ...current, last_test: result });
    }
    return result;
  });
}

function needsTest(current: SsoSettings, body: SsoSettingsUpdate): boolean {
  if (!body.enabled) return false;
  const changed = signatureOf(body) !== signatureOf(current);
  return changed || !current.enabled;
}

function merged(current: SsoSettings, body: SsoSettingsUpdate): SsoSettings {
  const role = (key: string) =>
    current.role_options.find((option) => option.key === key);
  const workspace = (id: string) =>
    current.workspace_options.find((option) => option.id === id);
  const mappings = body.mappings.flatMap((row) => {
    const picked = {
      role: role(row.role),
      workspace: workspace(row.workspace_id),
    };
    return picked.role && picked.workspace
      ? [{ group: row.group, role: picked.role, workspace: picked.workspace }]
      : [];
  });
  const matches = tested.signature === signatureOf(body);
  return {
    ...current,
    enabled: body.enabled,
    protocol: body.protocol,
    provider_url: body.provider_url,
    client_id: body.client_id,
    secret_set: current.secret_set || body.client_secret !== undefined,
    domains: body.domains,
    mappings,
    last_test: matches ? tested.last : current.last_test,
    version: current.version + 1,
  };
}

export function saveMockSso(
  organisationId: string,
  body: SsoSettingsUpdate,
  key: string,
  ifMatch: string | null,
): SsoRead {
  return saves.run(key, body, () => {
    const forced = SAVE_FAILURES[variant()];
    if (forced) fail(forced);
    const current = stored(organisationId);
    if (ifMatch !== `"${current.version}"`) fail(ssoProblems.changed);
    const unproven = tested.signature !== signatureOf(body);
    if (needsTest(current, body) && unproven) fail(ssoProblems.notTested);
    const next = merged(current, body);
    saved.set(organisationId, next);
    return answer(next);
  });
}

export function resetMockSso(): void {
  saves.reset();
  tests.reset();
  saved.clear();
  tested.signature = null;
  tested.last = null;
}
// Mock only: the sign-in in memory, If-Match and a passing test checked, keys replayed, forced failures, no secret kept.
