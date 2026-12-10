import {
  createResourceStore,
  type ResourceStore,
  type WriteOutcome,
} from "@/lib/store";

import type {
  ChangeProposal,
  ProposalDecisionBody,
} from "../schemas/change-proposal-schema";
import { changeProposalsService } from "../services";

export type ProposalStore = ResourceStore<ChangeProposal>;

const RELOADS = [403, 404, 409, 412];

export function createProposalStore(
  workspaceId: string,
  proposalId: string,
): ProposalStore {
  return createResourceStore(
    async () => ({
      data: await changeProposalsService.get(workspaceId, proposalId),
    }),
    { isEmpty: () => false, invalidatedBy: changeProposalsService.subscribe },
  );
}

export async function decideProposal(
  store: ProposalStore,
  workspaceId: string,
  body: ProposalDecisionBody,
): Promise<WriteOutcome<ChangeProposal>> {
  const proposal = store.getState().resource.data;
  if (!proposal) return { ok: true, data: null };
  const outcome = await store.getState().write(
    `decide:${body.decision}`,
    async ({ idempotencyKey }) => {
      await changeProposalsService.decide(
        workspaceId,
        proposal.approval.id,
        body,
        { idempotencyKey, ifMatch: null },
      );
      return {
        data: await changeProposalsService.get(workspaceId, proposal.id),
      };
    },
    { version: null, body },
  );
  if (!outcome.ok && RELOADS.includes(outcome.error.status ?? 0)) {
    await store.getState().refresh();
  }
  return outcome;
}
// D14's store (06 §6.3), keyed by proposal: its read, and one decision with its key, followed by a reload.
