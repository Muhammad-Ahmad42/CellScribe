import { ProblemError, type AppError } from "@/lib/http/problem";

import { problemFixtures } from "./problem.fixtures";
import { currentScenario } from "./scenario-store";
import type { Scenario } from "./scenarios";

export const MOCK_DELAY_MS = { quick: 0, slow: 1500 } as const;

const SHARED_FAILURES: Partial<Record<Scenario, AppError>> = {
  error: problemFixtures.serverError,
  noPermission: problemFixtures.forbidden,
  accessChanged: problemFixtures.forbidden,
  revoked: problemFixtures.deviceRevoked,
  offline: problemFixtures.offline,
};

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runMock<T>(produce: () => T, failures: Partial<Record<Scenario, AppError>> = SHARED_FAILURES): Promise<T> {
  const scenario = currentScenario();
  await wait(scenario === "slow" ? MOCK_DELAY_MS.slow : MOCK_DELAY_MS.quick);
  const failure = failures[scenario];
  if (failure) throw new ProblemError(failure);
  return produce();
}
// Runs a mock answer under the current scenario: a delay when slow, and the scenario's problem when it fails.
