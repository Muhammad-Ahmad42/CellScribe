import { runMock } from "@/lib/mock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";

import {
  MANAGER_SOURCE,
  subscribeManagerMock,
} from "../mocks/manager-overview-subscribe";
import { operationsFailure, operationsFor } from "../mocks/operations-variants";
import { operationsFixtures } from "../mocks/operations.fixtures";
import type { OperationsService } from "./operations-service";

export const operationsService: OperationsService = {
  get: (_workspaceId, period) =>
    runMock(MANAGER_SOURCE, () => {
      const variant = variantFor(MANAGER_SOURCE);
      const failure = operationsFailure(variant, period);
      if (failure) throw structuredClone(failure);
      const view = operationsFor(variant, period);
      const scenario = scenarioFor(MANAGER_SOURCE);
      if (scenario === "empty") {
        return { ...structuredClone(operationsFixtures.empty), period };
      }
      if (scenario === "partial") {
        return { ...view, partial: operationsFixtures.partial.partial };
      }
      if (scenario === "stale") {
        return { ...view, stale: operationsFixtures.stale.stale };
      }
      return view;
    }),
  subscribe: subscribeManagerMock,
};
// The mock operations service: the period's fixture or a variant's, an empty, partial or stale shape under the manager scenario.
