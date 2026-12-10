import { type AppError, appError, signalFailure } from "@/lib/errors";
import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { mockMember } from "@/lib/session/mocks/mock-member";

import {
  ENERGY_PROPOSAL_ID,
  energyEmpty,
  energySample,
  energyStale,
} from "../mocks/energy.fixtures";
import { energyPageOf, markSent, proposalAnswers } from "../mocks/energy-mock";
import type { EnergyVariant } from "../mocks/energy-variants";
import type { EnergySendResult } from "../schemas/energy-schema";
import type { EnergyService } from "./energy-service";

const SOURCE = "changes";

const NOT_FOUND = appError("not_found", {
  status: 404,
  title: "Not found",
  traceId: "9a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b",
});

const variant = () => variantFor(SOURCE) as EnergyVariant | null;

function fail(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: SOURCE });
  throw thrown;
}

function member(workspaceId: string) {
  const found = workspaceId === NORTH.id ? mockMember(workspaceId) : null;
  return found ?? fail(NOT_FOUND);
}

function send(candidateId: string): EnergySendResult {
  const chosen = variant();
  if (chosen === "energySendFails") fail(problemFixtures.unavailable);
  if (chosen === "energySendRateLimited") fail(problemFixtures.rateLimited);
  markSent(candidateId);
  const kind = chosen === "energyProposalExists" ? "exists" : "created";
  return { kind, proposalId: ENERGY_PROPOSAL_ID };
}

export const energyService: EnergyService = {
  listEnergySavings: (workspaceId, { sort }) => {
    const maySend = () => member(workspaceId).can("change_proposals.create");
    const page = (from: typeof energySample) =>
      energyPageOf(from, sort, maySend(), variant());
    return runMock(SOURCE, () => page(energySample), {
      empty: energyEmpty,
      stale: page(energyStale),
    });
  },
  createChangeProposal: (workspaceId, body, { idempotencyKey }) =>
    runMock(SOURCE, () => {
      member(workspaceId);
      return proposalAnswers.run(idempotencyKey, body, () =>
        send(body.candidate_id),
      );
    }),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock energy service: North's candidates under the scenario and variant, and one keyed proposal per candidate; 404 elsewhere.
