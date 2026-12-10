import type { WriteOptions } from "@/lib/store";

import type {
  ChangeProposalCreate,
  EnergySavingPage,
  EnergySendResult,
  EnergySort,
} from "../schemas/energy-schema";

export interface EnergyListQuery {
  sort: EnergySort;
  cursor?: string;
  limit?: number;
}

export interface EnergyService {
  listEnergySavings(
    workspaceId: string,
    query: EnergyListQuery,
    options?: { signal?: AbortSignal },
  ): Promise<EnergySavingPage>;
  createChangeProposal(
    workspaceId: string,
    body: ChangeProposalCreate,
    options: WriteOptions,
  ): Promise<EnergySendResult>;
  subscribe?(listener: () => void): () => void;
}
// The energy service (D13 §6): a page of candidates by cell, and one proposal for one candidate, or the proposal that already exists.
