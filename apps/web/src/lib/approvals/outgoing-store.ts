import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { OutgoingMessage } from "./schemas/outgoing-schema";
import { outgoingService } from "./services";

export type OutgoingStore = ResourceStore<OutgoingMessage>;

export const outgoingStoreKey = (workspaceId: string, approvalId: string) =>
  `approvals.outgoing:${workspaceId}:${approvalId}`;

export function createOutgoingStore(
  workspaceId: string,
  approvalId: string,
): OutgoingStore {
  return createResourceStore<OutgoingMessage>(
    async ({ signal }) => ({
      data: await outgoingService.getOutgoing(workspaceId, approvalId, {
        signal,
      }),
    }),
    { isEmpty: () => false, invalidatedBy: outgoingService.subscribe },
  );
}
// O6's store, one per approval in the workspace's registry: the message as it will be sent, read again whenever O6 opens.
