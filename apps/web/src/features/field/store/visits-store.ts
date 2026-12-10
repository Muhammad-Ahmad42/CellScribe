import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { VisitsFilters } from "../schemas/visits-filters";
import type { Visit, VisitPage } from "../schemas/visits-schema";
import { visitsService } from "../services";

export const VISITS_PAGE_SIZE = 50;

export type VisitList = Omit<VisitPage, "data"> & { rows: Visit[] };

export interface VisitsMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type VisitsListStore = ResourceStore<VisitList>;
export type VisitsMoreStore = StoreApi<VisitsMoreState>;

export const visitsListKey = (workspaceId: string, filters: VisitsFilters) =>
  [
    "field.visits",
    workspaceId,
    filters.day ?? "today",
    filters.person ?? "all",
    filters.state ?? "any",
  ].join(":");

export const createVisitsMoreStore = (): VisitsMoreStore =>
  createStore<VisitsMoreState>()(() => ({ status: "idle", error: null }));

export const listOf = ({ data, ...page }: VisitPage): VisitList => ({
  ...page,
  rows: data,
});

export function createVisitsListStore(
  workspaceId: string,
  filters: VisitsFilters,
): VisitsListStore {
  return createResourceStore<VisitList>(
    async ({ signal }) => {
      const page = await visitsService.list(workspaceId, filters, { signal });
      return { data: listOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: visitsService.subscribe,
    },
  );
}
// K13's list of visits for one day and filters (K13 §6): its rows, counts and paging, refreshed when the toolbar changes the mock.
