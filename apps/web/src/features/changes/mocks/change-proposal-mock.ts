import { now } from "@/lib/clock";
import { type AppError, appError, signalFailure } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { capabilitiesOf, rolePreset } from "@/lib/session/mocks/role-presets";
import type { WriteOptions } from "@/lib/store";

import type {
  ChangeProposal,
  ProposalDecisionBody,
} from "../schemas/change-proposal-schema";
import * as fixtures from "./change-proposals.fixtures";

export const PROPOSAL_SOURCE = "changes";

const REASONS: Readonly<Record<string, string>> = {
  figure_wrong: "a figure is wrong",
  not_enough_evidence: "not enough evidence",
  other: "other",
};

const decided = new Map<string, ChangeProposal>();
const answers = createMockIdempotency<true>();

export function resetMockProposals() {
  decided.clear();
  answers.reset();
}

function fail(error: AppError): never {
  const problem = structuredClone(error);
  signalFailure(problem, {
    url: null,
    method: null,
    source: PROPOSAL_SOURCE,
  });
  throw problem;
}

const notFound = () =>
  fail(appError("not_found", { status: 404, title: "Not found" }));

function can(capability: string): boolean {
  const { rolePreset: name, release } = getMockControls();
  const role = rolePreset(name).role;
  if (!role) return false;
  const held: readonly string[] = capabilitiesOf(role, release, "workspace");
  return held.includes(capability);
}

const lacking = (action: string) => ({
  action,
  code: "missing_capability" as const,
  reason: "Deciding this needs the Reviewer role.",
  required_roles: ["Reviewer"],
});

const SHAPES: Readonly<Record<string, ChangeProposal>> = {
  proposalApproved: fixtures.proposalApproved,
  proposalRejected: fixtures.proposalRejected,
  proposalExpired: fixtures.proposalExpired,
  proposalOwnAuthor: fixtures.proposalOwnAuthor,
  proposalNotForYou: { ...fixtures.proposalWaiting, allowed_actions: [] },
  proposalNoGuardrails: { ...fixtures.proposalWaiting, guardrails: [] },
};

function forCaller(proposal: ChangeProposal): ChangeProposal {
  if (!proposal.allowed_actions.length) return proposal;
  if (can("approvals.decide.change_draft")) return proposal;
  return {
    ...proposal,
    allowed_actions: [],
    withheld_actions: [lacking("approve"), lacking("reject")],
  };
}

export function mockProposal(
  workspaceId: string,
  proposalId: string,
  base: ChangeProposal = fixtures.proposalWaiting,
): ChangeProposal {
  const variant = variantFor(PROPOSAL_SOURCE) ?? "";
  if (variant === "proposalNotFound") return notFound();
  if (workspaceId !== NORTH.id || proposalId !== fixtures.PROPOSAL_ID) {
    return notFound();
  }
  if (!can("change_proposals.read")) return fail(problemFixtures.forbidden);
  const held = decided.get(proposalId) ?? SHAPES[variant] ?? base;
  return structuredClone(forCaller(held));
}

function forcedFailure() {
  const variant = variantFor(PROPOSAL_SOURCE);
  if (variant === "proposalDecideFails") fail(problemFixtures.unavailable);
  if (variant === "proposalDecideRateLimited") {
    fail(problemFixtures.rateLimited);
  }
  if (variant === "proposalDecideConflict") {
    fail(appError("conflict", { status: 412, title: "Content changed" }));
  }
}

function record(proposal: ChangeProposal, body: ProposalDecisionBody) {
  const rejected = body.decision === "rejected";
  const status = rejected ? "rejected" : "approved";
  decided.set(proposal.id, {
    ...proposal,
    status,
    allowed_actions: [],
    withheld_actions: [],
    approval: {
      ...proposal.approval,
      decision: status,
      decided_by: {
        id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
        name: "Muhammad Aziz",
      },
      decided_at: new Date(now()).toISOString(),
      reason_label: rejected ? (REASONS[body.reason_code ?? ""] ?? null) : null,
    },
  });
  emitMockLiveEvent({
    type: "approval.decided",
    resource_type: "approval",
    resource_id: proposal.approval.id,
    version: status,
  });
}

export function decideMockProposal(
  workspaceId: string,
  approvalId: string,
  body: ProposalDecisionBody,
  { idempotencyKey }: WriteOptions,
): void {
  answers.run(idempotencyKey, { workspaceId, approvalId, body }, () => {
    forcedFailure();
    const proposal = mockProposal(workspaceId, fixtures.PROPOSAL_ID);
    if (proposal.approval.id !== approvalId) notFound();
    if (proposal.status !== "pending") {
      fail(appError("conflict", { status: 409, title: "Already decided" }));
    }
    if (!proposal.allowed_actions.length) fail(problemFixtures.forbidden);
    record(proposal, body);
    return true;
  });
}
// Mock only: D14's read for the caller and variant, and its decision under its key, refused as the contract says or as forced.
