import { describe, expect, it } from "vitest";

import { changeProposalStatusValues, guardrailStateValues } from "../generated/schema.ts";
import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const unmeasured = { kpi_name: "Accessibility", limit: "Stays above 99.0%", now: null, unit: "%", state: "unknown" } satisfies Schemas["Guardrail"];

const sent = {
  id: "019a9100-2b3c-7d4e-9f5a-6b7c8d9e0f02",
  cell_id: 4183,
  cell_name: "NR_0412_3",
  site_name: "Site 0412",
  kind: "low_traffic_window",
  window: null,
  guardrails: [unmeasured],
  proposal_id: "019a9110-2b3c-7d4e-9f5a-6b7c8d9e0f02",
  allowed_actions: [],
  withheld_actions: [],
} satisfies Schemas["EnergyCandidate"];

const ownProposal = {
  action: "approve",
  code: "author_cannot_approve",
  reason: "You wrote this proposal, so someone else must decide it.",
  required_roles: [],
} satisfies Schemas["ChangeProposal"]["withheld_actions"][number];

type Decision = operations["decideApproval"]["requestBody"]["content"]["application/json"];
type CreateHeaders = operations["createChangeProposal"]["parameters"]["header"];
type Conflict = operations["createChangeProposal"]["responses"][409]["content"]["application/problem+json"];

const content_hash = "sha256:937de78923e1122c7a17af11d3323fec8a9528e01078651307c68320824ab8b8";
const approve: Decision = { decision: "approved", content_hash };
const reject: Decision = { decision: "rejected", content_hash, reason_code: "not_enough_evidence", note: "Check a full week first." };
const headers: CreateHeaders = { "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4f" };
const conflict: Conflict = { type: "/problems/proposal-exists", title: "Already sent", status: 409, proposal_id: sent.proposal_id };

describe("the generated shapes of D13 and D14", () => {
  it("keep an unmeasured guardrail null, never 0", () => {
    expect(unmeasured.now).toBeNull();
    expect(guardrailStateValues).toContain(unmeasured.state);
  });

  it("name the existing proposal on the candidate and on the 409", () => {
    expect(conflict.proposal_id).toBe(sent.proposal_id);
    expect(headers["Idempotency-Key"]).toBeTruthy();
  });

  it("decide a change draft through the approvals decision, with the hash seen and a reason code", () => {
    expect([approve.content_hash, reject.content_hash]).toEqual([content_hash, content_hash]);
    expect(ownProposal.code).toBe("author_cannot_approve");
    expect(changeProposalStatusValues).toEqual(["pending", "approved", "rejected", "expired"]);
  });
});
// Tests that the generated D13 and D14 types accept the specs' shapes and decide through approvals.
