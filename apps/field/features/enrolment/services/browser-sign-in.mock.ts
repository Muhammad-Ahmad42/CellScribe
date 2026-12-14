import { runMock } from "@/lib/mock/run-mock";
import { currentScenario } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";

import { browserSignInFixtures } from "../mocks/enrolment.fixtures";
import type { BrowserOutcome } from "../schemas/enrolment";
import type { FieldConfig } from "../schemas/field-config";

const OUTCOMES: Partial<Record<Scenario, BrowserOutcome>> = {
  noBrowser: browserSignInFixtures.noBrowser,
  signInCancelled: browserSignInFixtures.cancelled,
  signInRefused: browserSignInFixtures.accessDenied,
  signInServiceDown: browserSignInFixtures.serviceDown,
  signInMisconfigured: browserSignInFixtures.misconfigured,
  signInTookTooLong: browserSignInFixtures.codeExpired,
  noPermission: browserSignInFixtures.muhammad,
};

export function signInWithBrowser(
  config: FieldConfig,
): Promise<BrowserOutcome> {
  void config;
  return runMock(
    () => OUTCOMES[currentScenario()] ?? browserSignInFixtures.hamza,
    {},
  );
}
// The system-browser sign-in on mock data, following the scenario menu; the live one is browser-sign-in.device.ts.
