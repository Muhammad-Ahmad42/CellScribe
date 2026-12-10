import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type {
  GroupPage,
  KpiPage,
  LoadDayPage,
} from "../schemas/start-reads-schema";
import {
  type CatalogueService,
  catalogueService,
  type LoadDaysService,
  loadDaysService,
} from "../services";

const EVENTS = ["reset"] as const;

export function loadDaysSource(
  workspaceId: string,
  service: LoadDaysService = loadDaysService,
): ReadSource<LoadDayPage> {
  return {
    key: `analyses.load-days:${workspaceId}`,
    events: [...EVENTS, "load.failed"],
    create: () =>
      createResourceStore<LoadDayPage>(
        async ({ signal }) => ({
          data: await service.listLoadDays(workspaceId, { signal }),
        }),
        { isEmpty: (page) => page.data.length === 0 },
      ),
  };
}

export function groupsSource(
  workspaceId: string,
  service: CatalogueService = catalogueService,
): ReadSource<GroupPage> {
  return {
    key: `analyses.groups:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<GroupPage>(
        async ({ signal }) => ({
          data: await service.listGroups(workspaceId, { signal }),
        }),
        { isEmpty: (page) => page.data.length === 0 },
      ),
  };
}

export function kpisSource(
  workspaceId: string,
  service: CatalogueService = catalogueService,
): ReadSource<KpiPage> {
  return {
    key: `analyses.kpis:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<KpiPage>(async ({ signal }) => ({
        data: await service.listKpis(workspaceId, { signal }),
      })),
  };
}
// E2's read stores (E2 §6): the loaded days, the groups and the KPI catalogue of one workspace, each with its own status.
