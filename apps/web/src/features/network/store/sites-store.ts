import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import {
  createResourceStore,
  type ResourceStore,
  type WriteOutcome,
} from "@/lib/store";

import type {
  CellCorrection,
  CellFilters,
  CellPage,
  CellRow,
  Group,
} from "../schemas/sites-schema";
import { sitesService } from "../services";

export const SITES_PAGE_SIZE = 50;

export interface SitesList {
  items: CellRow[];
  nextCursor: string | null;
  total: number;
  siteCount: number;
  withoutSite: number;
  allowed: CellPage["allowed_actions"];
  withheld: CellPage["withheld_actions"];
}

export interface SitesMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type SitesListStore = ResourceStore<SitesList>;
export type SitesMoreStore = StoreApi<SitesMoreState>;
export type SitesGroupsStore = ResourceStore<Group[]>;

export const sitesListKey = (workspaceId: string, filters: CellFilters) =>
  [
    "network.sites",
    workspaceId,
    filters.q ?? "",
    filters.rat ?? "all",
    filters.region ?? "all",
    filters.cluster ?? "all",
  ].join(":");

const listOf = (page: CellPage): SitesList => ({
  items: page.data,
  nextCursor: page.next_cursor,
  total: page.total,
  siteCount: page.site_count,
  withoutSite: page.without_site,
  allowed: page.allowed_actions,
  withheld: page.withheld_actions,
});

export function createSitesListStore(
  workspaceId: string,
  filters: CellFilters,
): SitesListStore {
  return createResourceStore<SitesList>(
    async ({ signal }) => ({
      data: listOf(await sitesService.list(workspaceId, filters, { signal })),
    }),
    { isEmpty: (list) => list.items.length === 0 },
  );
}

export function createSitesMoreStore(): SitesMoreStore {
  return createStore<SitesMoreState>()(() => ({ status: "idle", error: null }));
}

export function createSitesGroupsStore(workspaceId: string): SitesGroupsStore {
  return createResourceStore<Group[]>(async ({ signal }) => ({
    data: await sitesService.groups(workspaceId, { signal }),
  }));
}

function join(store: SitesListStore, page: CellPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { ...resource.data, items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
}

export async function showMoreSites(
  store: SitesListStore,
  more: SitesMoreStore,
  workspaceId: string,
  filters: CellFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await sitesService.list(workspaceId, { ...filters, cursor });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, page);
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export function correctCell(
  store: SitesListStore,
  workspaceId: string,
  row: CellRow,
  change: CellCorrection,
): Promise<WriteOutcome<SitesList>> {
  return store.getState().write(
    `correct:${row.id}`,
    async (options) => {
      const saved = await sitesService.correct(
        workspaceId,
        row.id,
        change,
        options,
      );
      const list = store.getState().resource.data;
      if (!list) return null;
      const items = list.items.map((each) =>
        each.id === saved.id ? saved : each,
      );
      return { data: { ...list, items } };
    },
    { version: `"${row.version}"`, body: change },
  );
}
// J9's cells for one search and filter set (J9 §6, §7): the first 50, the next page by cursor, the groups, and a row corrected in place.
