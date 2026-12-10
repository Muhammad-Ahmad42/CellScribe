import type { Complaint } from "../schemas/complaint-schema";
import {
  approvalOf,
  LEAD,
  complaintOf,
  RULE_MANAGER,
  stepsOf,
} from "./complaints-base";
import { noDataCell } from "./complaints-cells";
import { harbourDraft } from "./complaints-harbour-draft";
import { harbour, station } from "./complaints-main";

const SAM = { id: "019a6e8b-63f4-7c8e-8037-be5a4d9f6c82", name: "Sam Example" };

export const canalStreet: Complaint = complaintOf({
  id: "019a8d30-1b2c-7d3e-8f4a-5b6c7d8e9f01",
  email_id: "019a8d30-0a1b-7c2d-8e3f-4a5b6c7d8e02",
  label: "Canal Street",
  state: "needs_reply",
  received_at: "2026-11-18T04:20:00Z",
  verdict: "not_enough_data",
  assignee: SAM,
  message: {
    subject: "Fwd: Complaint, slow data on Canal Street",
    text: "Customer [name] on [phone number] says data is slow on Canal Street.",
    attachment_count: 0,
    gate_checks: [
      {
        label: "Sender on the allowlist",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
      {
        label: "Sender authenticated",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
    ],
  },
  cells: [noDataCell],
  findings: {
    summary: "The cell serving the place has no KPI data for these days.",
    not_enough_data: "CellScribe has no daily figures for this cell yet.",
  },
  draft: {
    ...harbourDraft(),
    number_check: { matched: 0, total: 0, mismatches: [] },
  },
});

export const oldFortGate: Complaint = complaintOf({
  id: "019a8d31-2c3d-7e4f-8a5b-6c7d8e9f0a01",
  email_id: "019a8d31-1b2c-7d3e-8f4a-5b6c7d8e9f02",
  label: "Old Fort Gate",
  state: "waiting_for_approval",
  received_at: "2026-11-18T03:50:00Z",
  verdict: "degraded",
  assignee: null,
  message: {
    subject: "Fwd: Complaint, calls fail at the gate",
    text: "Customer [name] on [phone number] cannot make calls near Old Fort Gate.",
    attachment_count: 0,
    gate_checks: [
      {
        label: "Sender on the allowlist",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
      {
        label: "Sender authenticated",
        state: "passed",
        passed_by: "gate",
        released_by_name: null,
      },
    ],
  },
  draft: {
    ...harbourDraft(),
    number_check: { matched: 0, total: 0, mismatches: [] },
  },
  approval: approvalOf({
    id: "019a8d31-3d4e-7f50-8b6c-7d8e9f0a1b03",
    requested_by: null,
    requested_at: "2026-11-18T04:00:00Z",
  }),
  steps: stepsOf(
    ["drafted", "done", "2026-11-18T04:00:00Z"],
    ["checked", "done", "2026-11-18T04:00:00Z", "No figures in the reply"],
    ["waiting", "current", "2026-11-18T04:00:00Z", RULE_MANAGER],
    ["approved", "to_do", null],
    ["sent", "to_do", null],
  ),
});

export const placeNotMatched: Complaint = {
  ...harbour,
  label: "near the new mall",
  verdict: "not_matched",
  place: { text: "near the new mall", method: "none" },
  cells: [],
  findings: { summary: null, not_enough_data: null },
  outage_check: { source: "kpi_files", result_label: "No cells were checked" },
};

export const figureHeld: Complaint = {
  ...harbour,
  draft: harbourDraft(true),
  withheld_actions: [],
  steps: stepsOf(
    ["drafted", "done", "2026-11-18T05:05:00Z"],
    ["checked", "failed", "2026-11-18T05:05:00Z", "0 of 1 figure matches"],
    ["waiting", "to_do", null],
    ["approved", "to_do", null],
    ["sent", "to_do", null],
  ),
};

export const returned: Complaint = {
  ...harbour,
  state: "returned",
  approval: approvalOf({
    id: "019a8d32-4e5f-7061-8c7d-8e9f0a1b2c03",
    status: "decided",
    requested_at: "2026-11-18T05:20:00Z",
    decided_by: LEAD,
    decided_at: "2026-11-18T05:30:00Z",
    decision: "rejected",
    reason_label: "Needs a person to answer",
  }),
  steps: stepsOf(
    ["drafted", "done", "2026-11-18T05:05:00Z"],
    ["checked", "done", "2026-11-18T05:05:00Z", "1 of 1 figure matches"],
    ["waiting", "done", "2026-11-18T05:20:00Z"],
    ["rejected", "done", "2026-11-18T05:30:00Z"],
    ["waiting", "to_do", null],
  ),
};

export const failed: Complaint = {
  ...station,
  state: "failed",
  step: "checking_cells",
};
// Mock only: F8's other complaints and variants: Canal Street, Old Fort Gate, a place not matched, a held figure, a return, a failure.
