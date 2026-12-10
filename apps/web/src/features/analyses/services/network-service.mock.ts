import { readNorth } from "../mocks/analyses-mock-reads";
import {
  pickFixture,
  subscribeToControls,
} from "../mocks/analyses-mock-variant";
import { networkFixtures } from "../mocks/network.fixtures";
import type { NetworkService } from "./network-service";

const { kpiSummary, kpiGap, networkHealth, networkGaps } = networkFixtures;

export const networkService: NetworkService = {
  getKpiSummary: (workspaceId) =>
    readNorth(workspaceId, () =>
      pickFixture({ notScored: kpiGap }, kpiSummary),
    ),
  getNetworkHealth: (workspaceId) =>
    readNorth(workspaceId, () =>
      pickFixture({ notScored: networkGaps }, networkHealth),
    ),
  subscribe: subscribeToControls,
};
// The mock network service (V1): North's key KPIs and network health, with a missing value and day in their variant; 404 elsewhere.
