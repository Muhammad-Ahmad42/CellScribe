import type { ApprovalReasons } from "../reject-reasons";

export interface ApprovalReasonsService {
  listReasons(workspaceId: string): Promise<ApprovalReasons>;
  subscribe?(listener: () => void): () => void;
}
// The approval reasons service: the reject reasons per subject type in one workspace (O7-Q5 (a)), and the mock's change signal.
