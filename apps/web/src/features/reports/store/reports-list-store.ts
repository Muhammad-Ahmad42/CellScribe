import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { ReportFilters } from "../schemas/report-filters";
import type { Report, ReportPage } from "../schemas/report-schema";
import { reportsService } from "../services";

export const REPORTS_PAGE_SIZE = 50;

export interface ReportList {
  items: Report[];
  nextCursor: string | null;
  stale: ReportPage["stale"];
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type ReportListStore = ResourceStore<ReportList>;
export type MoreStore = StoreApi<MoreState>;

export const reportListKey = (workspaceId: string, filters: ReportFilters) =>
  [
    "reports.list",
    workspaceId,
    filters.state ?? "all",
    [...(filters.kind ?? [])].sort().join(","),
    filters.day ?? "any",
  ].join(":");

export function createMoreStore(wanted = REPORTS_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted,
  }));
}

async function readItems(
  workspaceId: string,
  filters: ReportFilters,
  wanted: number,
) {
  const read = (cursor?: string) =>
    reportsService.listReports(workspaceId, { ...filters, cursor });
  const first = await read();
  let page = first;
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  const { stale } = first;
  return { first, list: { items, nextCursor: page.next_cursor, stale } };
}

export function createReportListStore(
  workspaceId: string,
  filters: ReportFilters,
  more: MoreStore,
): ReportListStore {
  return createResourceStore<ReportList>(
    async () => {
      const wanted = Math.max(REPORTS_PAGE_SIZE, more.getState().wanted);
      const { first, list } = await readItems(workspaceId, filters, wanted);
      const mark = first.stale;
      const stale = mark
        ? { lastArrivedAt: mark.last_file_at, expectedBy: null }
        : null;
      return { data: list, stale };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: reportsService.subscribe,
    },
  );
}

function join(store: ReportListStore, more: MoreStore, page: ReportPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { ...resource.data, items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
  more.setState({ wanted: items.length });
}

export async function showMoreReports(
  store: ReportListStore,
  more: MoreStore,
  workspaceId: string,
  filters: ReportFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await reportsService.listReports(workspaceId, {
      ...filters,
      cursor,
    });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, more, page);
    } else {
      more.setState({ wanted: before.data.items.length + REPORTS_PAGE_SIZE });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

// The reports list store of one filter set (G1 §6): its first pages, the next page joined at the foot, and a refresh that keeps the rows.
