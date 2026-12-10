import type { ChangeDetail } from "../lib/verification-types";

export interface ChangeDetailService {
  getChange(workspaceId: string, changeId: string): Promise<ChangeDetail>;
  subscribe?(listener: () => void): () => void;
}
// D10's change read (D10 §6): GET /changes/{changeId}, the change with every cell, its verdicts and a running comparison.
