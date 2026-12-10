import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { CellNeighbour } from "../schemas/sites-schema";
import { sitesService } from "../services";

export type SitesNeighboursStore = ResourceStore<CellNeighbour[]>;

export const sitesNeighboursKey = (workspaceId: string, cellId: number) =>
  `network.sites.neighbours:${workspaceId}:${cellId}`;

export function createSitesNeighboursStore(
  workspaceId: string,
  cellId: number,
): SitesNeighboursStore {
  return createResourceStore<CellNeighbour[]>(
    async ({ signal }) => ({
      data: (await sitesService.neighbours(workspaceId, cellId, { signal }))
        .data,
    }),
    { isEmpty: (list) => list.length === 0 },
  );
}
// One cell's neighbour list for J9's editor (J9 §4.7), read from D5's path, with its own failure and Retry.
