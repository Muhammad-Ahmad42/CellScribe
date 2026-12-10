import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CompliancePackPage,
  CompliancePackRow,
} from "../schemas/compliance-pack-schema";
import { compliancePacksService } from "../services";

export interface PackList {
  rows: CompliancePackRow[];
  nextCursor: string | null;
  defaultId: string | null;
  more: "idle" | "loading" | "error";
}

export type PackListStore = ResourceStore<PackList>;

export const packListKey = (workspaceId: string) =>
  `reports.compliancePacks:${workspaceId}`;

const staleOf = (page: CompliancePackPage) =>
  page.stale && {
    lastArrivedAt: page.stale.last_file_at,
    expectedBy: page.stale.usual_at,
  };

export function createPackListStore(workspaceId: string): PackListStore {
  return createResourceStore<PackList>(
    async () => {
      const page = await compliancePacksService.list(workspaceId, null);
      const data: PackList = {
        rows: page.data,
        nextCursor: page.next_cursor,
        defaultId: page.default_pack_id,
        more: "idle",
      };
      return { data, stale: staleOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: compliancePacksService.subscribe,
    },
  );
}

export async function showMorePacks(store: PackListStore, workspaceId: string) {
  const { resource } = store.getState();
  const list = resource.data;
  if (!list?.nextCursor || list.more === "loading") return;
  const set = (patch: Partial<PackList>) => {
    const now = store.getState().resource;
    if (now.data)
      store.setState({ resource: { ...now, data: { ...now.data, ...patch } } });
  };
  set({ more: "loading" });
  try {
    const page = await compliancePacksService.list(
      workspaceId,
      list.nextCursor,
    );
    const rows = [
      ...(store.getState().resource.data?.rows ?? []),
      ...page.data,
    ];
    set({ rows, nextCursor: page.next_cursor, more: "idle" });
  } catch (failure) {
    asAppError(failure);
    set({ more: "error" });
  }
}
// G3's list of packs (G3 §6): its first page with the default pack and the stale mark, and "Show more packs" joined at the foot.
