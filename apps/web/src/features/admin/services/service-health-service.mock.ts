import { problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { subscribeAdminMock } from "../mocks/service-health-subscribe";
import { healthFor } from "../mocks/service-health-variants";
import { serviceHealthFixtures } from "../mocks/service-health.fixtures";
import type { ServiceHealth } from "../schemas/service-health-schema";
import type { ServiceHealthService } from "./service-health-service";

const SOURCE = "admin";

function unavailableParts(): ServiceHealth {
  const health = structuredClone(serviceHealthFixtures.referenceMorning);
  const trace = "8d0f2b4c6e1a3c5e7a9b0d2f4c6e8a1b";
  const gone = { status: "unavailable" as const, trace_id: trace, value: null };
  health.queue = { ...health.queue, ...gone };
  health.ai_spend = { ...health.ai_spend, ...gone };
  return health;
}

function mockHealth(): ServiceHealth {
  const variant = variantFor(SOURCE);
  if (variant === "healthFails") throw structuredClone(problemFixtures.timeout);
  if (variant === "healthRateLimited") {
    throw structuredClone(problemFixtures.rateLimited);
  }
  return healthFor(variant);
}

export const serviceHealthService: ServiceHealthService = {
  get: () => runMock(SOURCE, mockHealth, { partial: unavailableParts() }),
  subscribe: subscribeAdminMock,
};
// The mock health service: the reference morning or a variant's, two parts unavailable for partial, under the admin scenario.
