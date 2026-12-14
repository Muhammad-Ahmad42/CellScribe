import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";

import {
  VALIDATION_FIXTURES,
  validationFixtures,
  type ValidationFixture,
  type ValidationFixtureData,
} from "../mocks/validation.fixtures";
import type { LastVerdict, Validation, Verdict } from "../schemas/validation";

const FIXTURE_FOR: Partial<Record<Scenario, ValidationFixture>> = {
  empty: "notLinked",
  partial: "noBaseline",
  offline: "waitingForWindow",
  stale: "waitingForWindow",
  error: "waitingForWindow",
  noPermission: "viewOnly",
  accessChanged: "viewOnly",
};

let seeded: { scenario: Scenario; fixture: ValidationFixture } | null = null;

function current(): ValidationFixtureData {
  const scenario = currentScenario();
  if (seeded && seeded.scenario === scenario) {
    return validationFixtures[seeded.fixture];
  }
  return validationFixtures[FIXTURE_FOR[scenario] ?? "baselineOnly"];
}

export { VALIDATION_FIXTURES, type ValidationFixture };

export function seedValidationMock(fixture: ValidationFixture): void {
  seeded = { scenario: currentScenario(), fixture };
}

export function resetValidationMock(): void {
  seeded = null;
}

export function readValidation(visitId: string): Promise<Validation> {
  return runMock(() => ({ ...current().validation, visit_id: visitId }), {
    revoked: problemFixtures.deviceRevoked,
  });
}

export function readVerdict(): Promise<Verdict | null> {
  return runMock(() => current().verdict, {
    error: problemFixtures.serverError,
    noPermission: problemFixtures.forbidden,
    accessChanged: problemFixtures.forbidden,
    offline: problemFixtures.offline,
    revoked: problemFixtures.deviceRevoked,
  });
}

export function readLastVerdict(): Promise<LastVerdict | null> {
  return runMock(() => current().lastRead, {});
}
// K7's mock service: the change, baseline and run kept on the phone, the verdict read and the last verdict read, by scenario.
