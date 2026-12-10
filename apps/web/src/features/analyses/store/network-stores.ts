import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { KpiSummary, NetworkHealth } from "../schemas/network-schema";
import { type NetworkService, networkService } from "../services";

export function kpiSummarySource(
  workspaceId: string,
  service: NetworkService = networkService,
): ReadSource<KpiSummary> {
  return {
    key: `analyses.kpi-summary:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<KpiSummary>(
        async ({ signal }) => ({
          data: await service.getKpiSummary(workspaceId, { signal }),
        }),
        {
          isEmpty: (summary) => summary.data.length === 0,
          invalidatedBy: service.subscribe,
        },
      ),
  };
}

export function networkHealthSource(
  workspaceId: string,
  service: NetworkService = networkService,
): ReadSource<NetworkHealth> {
  return {
    key: `analyses.network-health:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<NetworkHealth>(
        async ({ signal }) => ({
          data: await service.getNetworkHealth(workspaceId, { signal }),
        }),
        {
          isEmpty: (health) => health.groups.length === 0,
          invalidatedBy: service.subscribe,
        },
      ),
  };
}
// The V1 stores of one workspace (D1): the key KPIs and network health.
