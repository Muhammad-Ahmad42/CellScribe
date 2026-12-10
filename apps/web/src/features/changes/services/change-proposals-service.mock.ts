import { onMockControlsChanged, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import {
  decideMockProposal,
  mockProposal,
  PROPOSAL_SOURCE,
} from "../mocks/change-proposal-mock";
import { proposalPartial } from "../mocks/change-proposals.fixtures";
import type { ChangeProposalsService } from "./change-proposals-service";

const shapeNow = () =>
  scenarioFor(PROPOSAL_SOURCE) === "partial" ? proposalPartial : undefined;

export const changeProposalsService: ChangeProposalsService = {
  get: (workspaceId, proposalId) =>
    runMock(PROPOSAL_SOURCE, () =>
      mockProposal(workspaceId, proposalId, shapeNow()),
    ),
  decide: (workspaceId, approvalId, body, options) =>
    runMock(PROPOSAL_SOURCE, () =>
      decideMockProposal(workspaceId, approvalId, body, options),
    ),
  subscribe: (listener) => onMockControlsChanged(listener, PROPOSAL_SOURCE),
};
// The mock D14 service: the proposal and its decision under the changes source's scenario and variant.
