import { onMockControlsChanged, runMock } from "@/lib/mock";

import { PLANS_SOURCE } from "../mocks/plans-mock-access";
import { mockUsage } from "../mocks/usage-mock-state";
import { usageEmpty } from "../mocks/usage.fixtures";
import type { UsageService } from "./usage-service";

export const usageService: UsageService = {
  get: (_organisationId, { period }) =>
    runMock(PLANS_SOURCE, () => mockUsage(period), { empty: usageEmpty }),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock usage service: a month's usage under the admin scenario, an empty report, a partial month and a failing read.
