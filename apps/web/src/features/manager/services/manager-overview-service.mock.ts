import { runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import {
  MANAGER_SOURCE,
  subscribeManagerMock,
} from "../mocks/manager-overview-subscribe";
import {
  overviewFailure,
  overviewFor,
} from "../mocks/manager-overview-variants";
import { managerOverviewFixtures } from "../mocks/manager-overview.fixtures";
import type { ManagerOverview } from "../schemas/manager-overview-schema";
import type { ManagerOverviewService } from "./manager-overview-service";

function mockOverview(): ManagerOverview {
  const variant = variantFor(MANAGER_SOURCE);
  const failure = overviewFailure(variant);
  if (failure) throw structuredClone(failure);
  return overviewFor(variant);
}

export const managerOverviewService: ManagerOverviewService = {
  get: () =>
    runMock(MANAGER_SOURCE, mockOverview, {
      empty: structuredClone(managerOverviewFixtures.noAnalysis),
      partial: structuredClone(managerOverviewFixtures.partial),
      stale: structuredClone(managerOverviewFixtures.stale),
    }),
  subscribe: subscribeManagerMock,
};
// The mock overview service: the reference day or a variant's, an empty, partial or stale shape under the manager scenario.
