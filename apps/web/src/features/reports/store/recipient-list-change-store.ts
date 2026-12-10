import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { ListChange } from "../schemas/recipient-list-admin-schema";
import { recipientListAdminService as service } from "../services";

export type ListChangeStore = ResourceStore<ListChange>;

export const listChangeKey = (workspaceId: string, changeId: string) =>
  `reports.recipient-list-change:${workspaceId}:${changeId}`;

export function createListChangeStore(
  workspaceId: string,
  changeId: string,
): ListChangeStore {
  return createResourceStore<ListChange>(async ({ signal }) => ({
    data: await service.getChange(workspaceId, changeId, { signal }),
  }));
}
// One change opened by ?change= (J11 §1): read in any state, so the drawer finds its list and a closed change's line.
