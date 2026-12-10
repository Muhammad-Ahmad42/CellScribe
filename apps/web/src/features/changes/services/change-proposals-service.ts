import type { WriteOptions } from "@/lib/store";

import type {
  ChangeProposal,
  ProposalDecisionBody,
} from "../schemas/change-proposal-schema";

export interface ChangeProposalsService {
  get(workspaceId: string, proposalId: string): Promise<ChangeProposal>;
  decide(
    workspaceId: string,
    approvalId: string,
    body: ProposalDecisionBody,
    options: WriteOptions,
  ): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// D14's service (D14 §6): the proposal's read, its decision through POST /approvals/{id}/decision, and the mock's change signal.
