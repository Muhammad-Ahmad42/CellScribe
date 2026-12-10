import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  ChangePage,
  ChangeRow,
  ChangesFilters,
} from "../schemas/changes-schema";
import { changesService } from "../services";

export const CHANGES_PAGE_SIZE = 50;

export type ChangeList = Omit<ChangePage, "data"> & { rows: ChangeRow[] };

export interface ChangesMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type ChangeListStore = ResourceStore<ChangeList>;
export type ChangesMoreStore = StoreApi<ChangesMoreState>;

export const changeListKey = (workspaceId: string, filters: ChangesFilters) =>
  `changes.list:${workspaceId}:${filters.verdict ?? "all"}`;

export const createChangesMoreStore = (): ChangesMoreStore =>
  createStore<ChangesMoreState>()(() => ({ status: "idle", error: null }));

const listOf = ({ data, ...page }: ChangePage): ChangeList => ({
  ...page,
  rows: data,
});

export function createChangeListStore(
  workspaceId: string,
  filters: ChangesFilters,
): ChangeListStore {
  return createResourceStore<ChangeList>(
    async ({ signal }) => {
      const page = await changesService.listChanges(
        workspaceId,
        { ...filters, limit: CHANGES_PAGE_SIZE },
        { signal },
      );
      return { data: listOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: changesService.subscribe,
    },
  );
}

export async function showMoreChanges(
  store: ChangeListStore,
  more: ChangesMoreStore,
  workspaceId: string,
  filters: ChangesFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.next_cursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await changesService.listChanges(workspaceId, {
      ...filters,
      cursor,
      limit: CHANGES_PAGE_SIZE,
    });
    const { resource } = store.getState();
    if (!resource.data) return;
    const rows = [...resource.data.rows, ...page.data];
    const data = { ...resource.data, rows, next_cursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// D9's list store of one verdict (D9 §6): its first page, the next page joined at the foot, and a refresh that keeps the rows.
