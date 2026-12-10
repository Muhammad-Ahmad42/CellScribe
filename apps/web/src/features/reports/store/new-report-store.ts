import { appError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  GroupPage,
  KpiPage,
  RecipientListPage,
} from "../schemas/choices-schema";
import type { ReportCreate } from "../schemas/new-report-schema";
import type { ReportCreated } from "../schemas/report-created-schema";
import {
  type CatalogueService,
  catalogueService,
  type RecipientListsService,
  recipientListsService,
  reportsService,
} from "../services";

const EVENTS = ["reset"] as const;
const isEmpty = (page: { data: unknown[] }) => page.data.length === 0;

export type CreateStore = ResourceStore<ReportCreated>;

export const createStoreKey = (workspaceId: string) =>
  `reports.create:${workspaceId}`;

export function groupsSource(
  workspaceId: string,
  service: CatalogueService = catalogueService,
): ReadSource<GroupPage> {
  return {
    key: `reports.new.groups:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<GroupPage>(
        async ({ signal }) => ({
          data: await service.listGroups(workspaceId, { signal }),
        }),
        { isEmpty },
      ),
  };
}

export function kpisSource(
  workspaceId: string,
  service: CatalogueService = catalogueService,
): ReadSource<KpiPage> {
  return {
    key: `reports.new.kpis:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<KpiPage>(async ({ signal }) => ({
        data: await service.listKpis(workspaceId, { signal }),
      })),
  };
}

export function listsSource(
  workspaceId: string,
  service: RecipientListsService = recipientListsService,
): ReadSource<RecipientListPage> {
  return {
    key: `reports.new.lists:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<RecipientListPage>(
        async ({ signal }) => ({
          data: await service.listForReports(workspaceId, { signal }),
        }),
        { isEmpty },
      ),
  };
}

export function createCreateStore(): CreateStore {
  return createResourceStore<ReportCreated>(
    async () => {
      throw appError("defect", { title: "A create has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function createReport(
  store: CreateStore,
  workspaceId: string,
  body: ReportCreate,
) {
  return store.getState().write(
    "create",
    async (options) => ({
      data: await reportsService.createReport(workspaceId, body, options),
    }),
    { version: null, body },
  );
}
// O10's stores: the groups, the KPIs and the approved lists read once per visit, and the create keyed by its body.
