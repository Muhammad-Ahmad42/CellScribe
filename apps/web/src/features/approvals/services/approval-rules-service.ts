import type { ApprovalRules } from "../schemas/approval-schema";

export interface ApprovalRulesService {
  getRules(workspaceId: string): Promise<ApprovalRules>;
  subscribe?(listener: () => void): () => void;
}
// The approval rules service (E7 §6): who approves each type and the email agent's level, and the mock's change signal.
