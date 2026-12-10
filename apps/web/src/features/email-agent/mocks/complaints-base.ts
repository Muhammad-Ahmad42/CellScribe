import type { Complaint, ComplaintApproval } from "../schemas/complaint-schema";
import type { ReplyStep } from "../schemas/reply-schema";
import { CARE_DESK } from "./complaints-harbour-draft";
import { step, YOU } from "./reply-states";

export const CARE_LEAD = "Care lead";
export const RULE_LEAD = "Complaint replies: the care lead approves";
export const RULE_MANAGER = "Complaint replies: a manager approves";
export const ME = { id: YOU.id, name: YOU.name };
export const LEAD = {
  id: "019a6e8b-52e3-7b7d-9f26-ad4f3c8e5b71",
  name: CARE_LEAD,
};

type Row = [ReplyStep["kind"], ReplyStep["state"], string | null, string?];

export const stepsOf = (...rows: Row[]): ReplyStep[] =>
  rows.map(([kind, state, at, line]) =>
    step(kind, state, at, line ? { line } : {}),
  );

export const ahead = (): ReplyStep[] =>
  stepsOf(
    ["drafted", "to_do", null],
    ["checked", "to_do", null],
    ["waiting", "to_do", null],
    ["approved", "to_do", null],
    ["sent", "to_do", null],
  );

export function approvalOf(
  change: Partial<ComplaintApproval> & { id: string },
): ComplaintApproval {
  return {
    status: "pending",
    requested_at: "2026-11-18T04:40:00Z",
    requested_by: ME,
    decided_by: null,
    decided_at: null,
    decision: null,
    reason_label: null,
    allowed_actions: [],
    ...change,
  };
}

export type ComplaintParts = Pick<
  Complaint,
  "id" | "email_id" | "label" | "state" | "received_at" | "message"
> &
  Partial<Complaint>;

const WINDOW = {
  from_day: "2026-11-15",
  to_day: "2026-11-18",
  time_of_day: "evenings",
};

export function complaintOf(parts: ComplaintParts): Complaint {
  return {
    step: null,
    forwarded_by: CARE_DESK,
    assignee: ME,
    verdict: null,
    allowed_actions: [],
    withheld_actions: [],
    type_confidence_pct: 91,
    place: { text: parts.label, method: "near_place" },
    window: WINDOW,
    coverage: {
      days_checked: ["2026-11-15", "2026-11-16", "2026-11-17"],
      days_missing: [],
    },
    cells: [],
    outage_check: {
      source: "kpi_files",
      result_label: "No outage seen in the KPI files for 15 to 17 Nov",
    },
    findings: { summary: null, not_enough_data: null },
    draft: null,
    approval: null,
    steps: ahead(),
    sent_at: null,
    partial: null,
    stale: null,
    ...parts,
  };
}
// Mock only: the builders F8's fixtures share: the timeline steps, an approval and a complaint with its defaults.
