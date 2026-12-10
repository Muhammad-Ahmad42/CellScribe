import { subscribeMockControls } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  EnergyCandidate,
  EnergySavingPage,
  EnergySendResult,
  EnergySort,
} from "../schemas/energy-schema";
import {
  ENERGY_PROPOSAL_ID,
  energyDailyOnly,
  energySample,
} from "./energy.fixtures";
import type { EnergyVariant } from "./energy-variants";

const sent = new Set<string>();

export const proposalAnswers = createMockIdempotency<EnergySendResult>();

subscribeMockControls(() => {
  sent.clear();
  proposalAnswers.reset();
});

export const markSent = (candidateId: string) => void sent.add(candidateId);

function waiting(each: EnergyCandidate): EnergyCandidate {
  return { ...each, proposal_id: ENERGY_PROPOSAL_ID, allowed_actions: [] };
}

function shaped(
  each: EnergyCandidate,
  variant: EnergyVariant | null,
): EnergyCandidate {
  const chosen = each.cell_name === "NR_0412_2";
  if (sent.has(each.id) || (variant === "energySent" && chosen)) {
    return waiting(each);
  }
  if (variant !== "energyAtRisk" || !chosen) return each;
  const [first, ...rest] = each.guardrails;
  if (!first) return each;
  const risky = { ...first, now: 0.9, state: "at_risk" as const };
  return { ...each, guardrails: [risky, ...rest] };
}

function withAccess(each: EnergyCandidate, maySend: boolean): EnergyCandidate {
  if (maySend || each.proposal_id) return each;
  const refusal = {
    action: "send_for_approval",
    code: "missing_capability" as const,
    reason: "Engineers send candidates for approval",
    required_roles: ["Engineer"],
  };
  return { ...each, allowed_actions: [], withheld_actions: [refusal] };
}

export function energyPageOf(
  page: EnergySavingPage,
  sort: EnergySort,
  maySend: boolean,
  variant: EnergyVariant | null,
): EnergySavingPage {
  const base = variant === "energyDailyOnly" ? energyDailyOnly : page;
  const direction = sort === "-cell" ? -1 : 1;
  const data = base.data
    .map((each) => withAccess(shaped(each, variant), maySend))
    .toSorted((a, b) => direction * a.cell_name.localeCompare(b.cell_name));
  return structuredClone({ ...base, data });
}

export const energyDefault = energySample;
// The mock list of D13: the variant's shape, the candidates sent so far as waiting, who may send, and the sort by cell name.
