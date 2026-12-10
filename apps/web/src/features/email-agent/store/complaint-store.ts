import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { Complaint } from "../schemas/complaint-schema";
import { complaintsService } from "../services";

export type ComplaintStore = ResourceStore<Complaint>;

export const complaintStoreKey = (workspaceId: string, complaintId: string) =>
  `emailAgent.complaint:${workspaceId}:${complaintId}`;

export function createComplaintStore(
  workspaceId: string,
  complaintId: string,
): ComplaintStore {
  return createResourceStore<Complaint>(
    async () => {
      const { complaint, version } = await complaintsService.getComplaint(
        workspaceId,
        complaintId,
      );
      return { data: complaint, version };
    },
    { isEmpty: () => false, invalidatedBy: complaintsService.subscribe },
  );
}
// F8's store, one per complaint in the workspace's registry (F8 §5): the complaint with its draft's version as the ETag for If-Match.
