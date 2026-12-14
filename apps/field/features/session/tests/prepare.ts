import { deviceSessionFixtures } from "@/lib/session/mocks/device-session.fixtures";
import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { useSessionStore } from "@/lib/session/session-store";

import type { SessionVariant } from "../lib/variants";
import { resetLocalDb } from "../services/local-db.mock";
import { setSpeedTestPace } from "../services/speedtest.mock";
import { setVariant } from "../services/variant.mock";
import { resetSessionStores, useVariantStore } from "../store/variant-store";

export const site0412 = "019a9a40-1a2b-7c3d-8e4f-5a6b7c8d9e02";

export function prepare(
  scenario: Scenario = "default",
  variant: SessionVariant = "standard",
  pace = 1,
): void {
  useScenarioStore.setState({ scenario, boot: "enrolled" });
  useSessionStore.setState({
    status: "enrolled",
    session: deviceSessionFixtures.enrolled,
  });
  setVariant(variant);
  useVariantStore.setState({ variant });
  setSpeedTestPace(pace);
  resetLocalDb();
  resetSessionStores();
}

export function finish(): void {
  resetSessionStores();
  setVariant("standard");
}
// Test set-up for K4 to K6: the scenario, the enrolled phone, the session fixture, a fast speed test and fresh stores.
