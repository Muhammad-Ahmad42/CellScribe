import type { ChangeProposal } from "../schemas/change-proposal-schema";

export const PROPOSAL_ID = "019a8d27-8172-73a4-95b6-2b3c4d5e6f78";
export const PROPOSAL_APPROVAL_ID = "019a8d26-7071-7293-84a5-1a2b3c4d5e67";

export const proposalWaiting: ChangeProposal = {
  id: PROPOSAL_ID,
  summary: "Sleep mode on NR_0412_2, 01:00 to 05:00 UTC+03:00",
  cells: [{ id: 4122, name: "NR_0412_2", site_name: "Site 0412" }],
  window: { start_hour: 1, end_hour: 5, weekdays: [1, 2, 3, 4, 5, 6, 7] },
  parameters: [
    {
      parameter: "Cell sleep mode",
      unit: null,
      current: "Off",
      proposed: "On",
      rollback_value: "Off",
    },
    {
      parameter: "Sleep window",
      unit: null,
      current: "None",
      proposed: "01:00 to 05:00",
      rollback_value: "None",
    },
  ],
  guardrails: [
    {
      kpi_name: "Drop rate",
      limit: "Stays below 1.0%",
      now: 0.4,
      unit: "%",
      state: "holds",
    },
    {
      kpi_name: "RRC setup success",
      limit: "Stays above 98.0%",
      now: 99.1,
      unit: "%",
      state: "holds",
    },
  ],
  written_by: "CellScribe",
  created_at: "2026-11-17T20:10:00Z",
  status: "pending",
  approval: {
    id: PROPOSAL_APPROVAL_ID,
    required_roles: ["Reviewers"],
    why: "A change to the network always needs approval.",
    requested_at: "2026-11-17T20:10:00Z",
    expires_at: "2026-11-24T20:10:00Z",
    decision: null,
    decided_by: null,
    decided_at: null,
    reason_label: null,
    content_hash:
      "sha256:c2d8fd1044017d2f42e6da80c3006c2702b01022b6218ecb7c48d5878e22c1db",
  },
  allowed_actions: ["approve", "reject"],
  withheld_actions: [],
  version: 1,
  partial: null,
};

const REVIEWER = {
  id: "019a6e91-2222-7b22-8c22-222222222222",
  name: "RAN optimisation",
};

function decidedAs(
  status: "approved" | "rejected",
  reason: string | null,
): ChangeProposal {
  return {
    ...proposalWaiting,
    status,
    allowed_actions: [],
    approval: {
      ...proposalWaiting.approval,
      decision: status,
      decided_by: REVIEWER,
      decided_at: "2026-11-18T06:05:00Z",
      reason_label: reason,
    },
  };
}

export const proposalApproved = decidedAs("approved", null);
export const proposalRejected = decidedAs("rejected", "not enough evidence");

export const proposalExpired: ChangeProposal = {
  ...proposalWaiting,
  status: "expired",
  allowed_actions: [],
  approval: {
    ...proposalWaiting.approval,
    decided_at: "2026-11-24T20:10:00Z",
  },
};

const withheld = (action: "approve" | "reject") => ({
  action,
  code: "author_cannot_approve" as const,
  reason: "You wrote this proposal, so someone else must decide it.",
  required_roles: [],
});

export const proposalOwnAuthor: ChangeProposal = {
  ...proposalWaiting,
  allowed_actions: [],
  withheld_actions: [withheld("approve"), withheld("reject")],
};

export const proposalPartial: ChangeProposal = {
  ...proposalWaiting,
  guardrails: proposalWaiting.guardrails.map((row, index) =>
    index === 1 ? { ...row, now: null, state: "unknown" } : row,
  ),
  partial: {
    files_loaded: 3,
    files_expected: 4,
    load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
    missing: ["RRC setup success"],
  },
};
// Mock only: D14's proposal in each state (D14 §6), at E7's change draft ID; the sleep-mode parameters are proposed (D14-Q3).
