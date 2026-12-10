import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CellEvent,
  CellIssue,
  CellList,
  CellPageQuery,
} from "../lib/cell-page-types";
import { cellPageHistoryService } from "../services";

export const CELL_PAGE_LIMIT = 50;

type Page<T> = { data: T[]; next_cursor: string | null };
type PageRead<T> = (query: CellPageQuery) => Promise<Page<T>>;

export type MoreState = {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  added: number;
};

export type MoreStore = StoreApi<MoreState>;
export type ListStore<T> = ResourceStore<CellList<T>>;

export function createMoreStore(): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    added: 0,
  }));
}

function createListStore<T>(read: PageRead<T>): ListStore<T> {
  return createResourceStore<CellList<T>>(
    async () => {
      const page = await read({ limit: CELL_PAGE_LIMIT });
      return { data: { items: page.data, nextCursor: page.next_cursor } };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: cellPageHistoryService.subscribe,
    },
  );
}

export async function showMore<T>(
  store: ListStore<T>,
  more: MoreStore,
  read: PageRead<T>,
) {
  const { resource } = store.getState();
  const cursor = resource.data?.nextCursor;
  if (!resource.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await read({ limit: CELL_PAGE_LIMIT, cursor });
    const items = [...resource.data.items, ...page.data];
    const data = { items, nextCursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle", added: page.data.length });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export const issuesRead =
  (workspaceId: string, cellId: number): PageRead<CellIssue> =>
  (query) =>
    cellPageHistoryService.listIssues(workspaceId, cellId, query);

export const eventsRead =
  (workspaceId: string, cellId: number, from: string, to: string) =>
  (query: CellPageQuery): Promise<Page<CellEvent>> =>
    cellPageHistoryService.listEvents(workspaceId, cellId, {
      ...query,
      from,
      to,
    });

export const createIssuesStore = (workspaceId: string, cellId: number) =>
  createListStore(issuesRead(workspaceId, cellId));

export const createEventsStore = (
  workspaceId: string,
  cellId: number,
  period: { from: string; to: string },
) => createListStore(eventsRead(workspaceId, cellId, period.from, period.to));
// D5's paged stores (D5 §7): the issue history and the events, 50 at a time, with "Show more" joining the next page at the foot.
