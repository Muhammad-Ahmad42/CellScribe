import type { Count } from "@/lib/counts";
import type { WriteOptions } from "@/lib/store";

import type {
  Approval,
  ApprovalDecision,
  ApprovalPage,
  ApprovalsSummary,
  ApprovalSubjectType,
  ApprovalView,
} from "../schemas/approval-schema";

export interface ApprovalListQuery {
  view: ApprovalView;
  type: ApprovalSubjectType | null;
  limit: number;
  cursor: string | null;
}

export interface ApprovalsService {
  getWaitingCount(workspaceId: string): Promise<Count>;
  getSummary(workspaceId: string): Promise<ApprovalsSummary>;
  list(workspaceId: string, query: ApprovalListQuery): Promise<ApprovalPage>;
  decide(
    workspaceId: string,
    approvalId: string,
    body: ApprovalDecision,
    options: WriteOptions,
  ): Promise<Approval>;
  subscribe?(listener: () => void): () => void;
}
// The approvals service (C1 §6, E7 §6, D1 §6): the count, the summary, a page of one tab, a decision, and the mock's change signal.
