import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { RunListItem, RunPage } from "../schemas/run-list-schema";
import { runsService } from "../services";
import type { RunFilters } from "../services/runs-service";
import { staleOf } from "./stale-mark";

export const RUNS_PAGE_SIZE = 50;

export interface RunList {
  items: RunListItem[];
  nextCursor: string | null;
  stale: RunPage["stale"];
  allowedActions: RunPage["allowed_actions"];
  withheldActions: RunPage["withheld_actions"];
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type RunListStore = ResourceStore<RunList>;
export type MoreStore = StoreApi<MoreState>;

export const runListKey = (workspaceId: string, filters: RunFilters) =>
  [
    "analyses.runs",
    workspaceId,
    filters.state ?? "all",
    [...(filters.trigger ?? [])].sort().join(","),
    filters.day ?? "any",
  ].join(":");

export function createMoreStore(wanted = RUNS_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted,
  }));
}

function listOf(first: RunPage, items: RunListItem[], cursor: string | null) {
  const { stale, allowed_actions, withheld_actions } = first;
  return {
    items,
    nextCursor: cursor,
    stale,
    allowedActions: allowed_actions,
    withheldActions: withheld_actions,
  };
}

async function readItems(
  workspaceId: string,
  filters: RunFilters,
  wanted: number,
): Promise<RunList> {
  const read = (cursor?: string) =>
    runsService.listRuns(workspaceId, { ...filters, cursor });
  const first = await read();
  let page = first;
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return listOf(first, items, page.next_cursor);
}

export function createRunListStore(
  workspaceId: string,
  filters: RunFilters,
  more: MoreStore,
): RunListStore {
  return createResourceStore<RunList>(
    async () => {
      const wanted = Math.max(RUNS_PAGE_SIZE, more.getState().wanted);
      const data = await readItems(workspaceId, filters, wanted);
      return { data, stale: staleOf(data) };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: runsService.subscribe,
    },
  );
}

function join(store: RunListStore, more: MoreStore, page: RunPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { ...resource.data, items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
  more.setState({ wanted: items.length });
}

export async function showMoreRuns(
  store: RunListStore,
  more: MoreStore,
  workspaceId: string,
  filters: RunFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await runsService.listRuns(workspaceId, {
      ...filters,
      cursor,
    });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, more, page);
    } else {
      more.setState({ wanted: before.data.items.length + RUNS_PAGE_SIZE });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// The runs list store of one filter set (E1 §6): its first pages, the next page joined at the foot, and a refresh that keeps the rows.
