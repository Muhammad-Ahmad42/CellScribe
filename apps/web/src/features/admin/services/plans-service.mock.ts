import { onMockControlsChanged, runMock } from "@/lib/mock";

import { PLANS_SOURCE } from "../mocks/plans-mock-access";
import {
  changeMock,
  mockSubscription,
  sessionMock,
} from "../mocks/plans-mock-state";
import type { PlansService } from "./plans-service";

export { resetMockPlans } from "../mocks/plans-mock-state";

export const plansService: PlansService = {
  get: () => runMock(PLANS_SOURCE, () => mockSubscription()),
  change: (_organisationId, body, { idempotencyKey }) =>
    runMock(PLANS_SOURCE, () => changeMock(body, idempotencyKey)),
  startPayment: () => runMock(PLANS_SOURCE, () => sessionMock()),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock plans service: the subscription under the admin scenario, a plan change kept in memory, and the card page's address.
