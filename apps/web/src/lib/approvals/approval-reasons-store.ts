import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { ApprovalReasons } from "./reject-reasons";
import { approvalReasonsService } from "./services";

export const APPROVAL_REASONS_KEY = "approvals.reasons";

export function createApprovalReasonsStore(
  workspaceId: string,
): ResourceStore<ApprovalReasons> {
  return createResourceStore<ApprovalReasons>(
    async () => ({
      data: await approvalReasonsService.listReasons(workspaceId),
    }),
    {
      isEmpty: (data) => data.data.length === 0,
      invalidatedBy: approvalReasonsService.subscribe,
    },
  );
}
// The reason catalogue store of one workspace (O7-Q5 (a)): read once, kept for every opener in the workspace's registry.
