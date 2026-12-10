import { type AppError, asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { PackCell } from "../schemas/compliance-pack-schema";
import { compliancePacksService } from "../services";

export interface PackCells {
  rows: PackCell[];
  nextCursor: string | null;
  total: number;
  slot: number;
}

export type PackCellsStore = ResourceStore<PackCells>;

export const packCellsKey = (ws: string, packId: string, kpi: number | null) =>
  `reports.compliancePackCells:${ws}:${packId}:${kpi ?? "first"}`;

export function createPackCellsStore(
  workspaceId: string,
  packId: string,
  kpi: number | null,
): PackCellsStore {
  return createResourceStore<PackCells>(
    async () => {
      const page = await compliancePacksService.cells(workspaceId, packId, {
        kpi,
        cursor: null,
      });
      const data = {
        rows: page.data,
        nextCursor: page.next_cursor,
        total: page.total,
        slot: page.kpi_slot,
      };
      return { data };
    },
    {
      isEmpty: (cells) => cells.rows.length === 0,
      invalidatedBy: compliancePacksService.subscribe,
    },
  );
}

export async function showMoreCells(
  store: PackCellsStore,
  workspaceId: string,
  packId: string,
): Promise<AppError | null> {
  const cells = store.getState().resource.data;
  if (!cells?.nextCursor) return null;
  try {
    const page = await compliancePacksService.cells(workspaceId, packId, {
      kpi: cells.slot,
      cursor: cells.nextCursor,
    });
    const now = store.getState().resource;
    if (!now.data) return null;
    const rows = [...now.data.rows, ...page.data];
    const data = { ...now.data, rows, nextCursor: page.next_cursor };
    store.setState({ resource: { ...now, data } });
    return null;
  } catch (failure) {
    return asAppError(failure);
  }
}
// G3's cells pulling one KPI down (G3 §6): the first ten for the pack and KPI, and "Show more cells" joining the next ten at the foot.
