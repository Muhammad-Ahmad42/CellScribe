import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";

import { settingsFixtures } from "../mocks/settings.fixtures";
import type { CachedDetails } from "../schemas/settings";

function fixtureForScenario(): CachedDetails {
  return currentScenario() === "partial"
    ? settingsFixtures.noSpeedTestServer
    : settingsFixtures.enrolled;
}

export async function readCachedDetails(): Promise<CachedDetails | null> {
  return currentScenario() === "slow" ? null : fixtureForScenario();
}

export function readDeviceDetails(): Promise<CachedDetails> {
  return runMock(
    () => ({
      ...fixtureForScenario(),
      checked_at: clockFixtures.referenceMorning,
    }),
    {
      error: problemFixtures.timeout,
      offline: problemFixtures.offline,
      accessChanged: problemFixtures.forbidden,
      revoked: problemFixtures.deviceRevoked,
    },
  );
}
// K9's device details on mock data: the cached answer at once (none when slow), then the refresh under the scenario.
