import { type Count, type CountSource, createCountStore } from "@/lib/counts";
import type { ResourceStore } from "@/lib/store";

import { approvalsService } from "../services";

export function createApprovalsCountStore(
  workspaceId: string,
): ResourceStore<Count> {
  return createCountStore(
    () => approvalsService.getWaitingCount(workspaceId),
    approvalsService.subscribe,
  );
}

export const approvalsCountSource: CountSource = {
  key: "approvals.waiting-count",
  events: ["approval.requested", "approval.decided", "reset"],
  create: createApprovalsCountStore,
};
// The approvals count store of one workspace: the shared count store and its source (key, live events, factory) over the approvals service.
