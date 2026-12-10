import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { LoadCell } from "../schemas/load-health-schema";
import { type LoadsService, loadsService } from "../services";
import type { MoreStore } from "./runs-store";

export const CELLS_PAGE = 25;

export interface CellList {
  items: LoadCell[];
  nextCursor: string | null;
}

export type CellListStore = ResourceStore<CellList>;

export const cellListKey = (
  workspaceId: string,
  loadId: string,
  find: string,
) => `analyses.load-cells:${workspaceId}:${loadId}:${find}`;

export function createCellListStore(
  workspaceId: string,
  loadId: string,
  find: string,
  service: LoadsService = loadsService,
): CellListStore {
  return createResourceStore<CellList>(
    async ({ signal }) => {
      const page = await service.listLoadCells(workspaceId, loadId, {
        find,
        limit: CELLS_PAGE,
        signal,
      });
      return { data: { items: page.data, nextCursor: page.next_cursor } };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: service.subscribe,
    },
  );
}

type Reading = { workspaceId: string; loadId: string; find: string };

export async function showMoreCells(
  store: CellListStore,
  more: MoreStore,
  reading: Reading,
  service: LoadsService = loadsService,
) {
  const { resource } = store.getState();
  const cursor = resource.data?.nextCursor;
  if (!resource.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await service.listLoadCells(
      reading.workspaceId,
      reading.loadId,
      { find: reading.find, limit: CELLS_PAGE, cursor },
    );
    const items = [...resource.data.items, ...page.data];
    const data = { items, nextCursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// E4's cells store for one search (E4 §6): the first page, and the next page joined at the foot through its cursor.
