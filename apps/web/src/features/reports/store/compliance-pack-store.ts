import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { CompliancePack } from "../schemas/compliance-pack-schema";
import { compliancePacksService } from "../services";
import { coverNoteVersion } from "../services/compliance-packs-service";

export type PackStore = ResourceStore<CompliancePack>;

export const packStoreKey = (workspaceId: string, packId: string) =>
  `reports.compliancePack:${workspaceId}:${packId}`;

export function createPackStore(
  workspaceId: string,
  packId: string,
): PackStore {
  return createResourceStore<CompliancePack>(
    async () => {
      const pack = await compliancePacksService.get(workspaceId, packId);
      const stale = pack.stale && {
        lastArrivedAt: pack.stale.last_file_at,
        expectedBy: pack.stale.usual_at,
      };
      return { data: pack, version: coverNoteVersion(pack), stale };
    },
    {
      isEmpty: () => false,
      invalidatedBy: compliancePacksService.subscribe,
    },
  );
}
// G3's store for one pack in the workspace's registry (G3 §5): the pack, its cover note's version as the If-Match of an edit.
