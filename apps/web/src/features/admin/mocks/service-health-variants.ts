import type { ServiceHealth } from "../schemas/service-health-schema";
import { serviceHealthFixtures } from "./service-health.fixtures";

const HEALTH: Readonly<Record<string, ServiceHealth>> = {
  healthReportLate: serviceHealthFixtures.reportLate,
  healthLow: serviceHealthFixtures.healthLow,
  healthOverBudget: serviceHealthFixtures.overBudget,
  healthAiStopped: serviceHealthFixtures.aiStopped,
  healthMailboxDisconnected: serviceHealthFixtures.mailboxDisconnected,
  healthJobsWaiting: serviceHealthFixtures.jobsWaiting,
  healthNoBudget: serviceHealthFixtures.noBudget,
  healthMissingDay: serviceHealthFixtures.missingDay,
  healthQueueUnavailable: serviceHealthFixtures.queueUnavailable,
};

export const SERVICE_HEALTH_VARIANTS: readonly string[] = [
  ...Object.keys(HEALTH),
  "healthFails",
  "healthRateLimited",
  "supportNone",
  "supportManyPast",
  "supportWithheld",
  "supportNoneSetUp",
  "supportAirGapped",
  "supportFails",
  "supportRateLimited",
  "supportMoreFails",
  "supportGrantMfa",
  "supportGrantExists",
  "supportExtendShorter",
  "supportExtendMfaRequired",
  "supportWriteTimeout",
  "supportWriteRateLimited",
  "supportWriteForbidden",
  "supportWriteEnded",
  "supportWriteChanged",
];

export function healthFor(variant: string | null): ServiceHealth {
  return structuredClone(
    (variant ? HEALTH[variant] : undefined) ??
      serviceHealthFixtures.referenceMorning,
  );
}
// J21's switcher variants (J21 §8): each alert and part state, a failing read, and each support list and write state.
