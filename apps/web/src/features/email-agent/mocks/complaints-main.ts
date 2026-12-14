import type { Complaint } from "../schemas/complaint-schema";
import {
  approvalOf,
  LEAD,
  complaintOf,
  RULE_LEAD,
  stepsOf,
} from "./complaints-base";
import { nr01741, nr04122, nr04123, nr00731 } from "./complaints-cells";
import { harbourDraft } from "./complaints-harbour-draft";
import { RIVERSIDE_REPLY_ID } from "./reply-others";

const IDS = {
  harbour: "019a8d28-9c0d-7e1f-8a2b-3c4d5e6f7a01",
  station: "019a8d2f-7e8f-7a9b-8cad-1e2f3a4b5c01",
  riverside: "019a8d1d-2c3d-7e4f-8a5b-6c7d8e9f0a01",
  hillPark: "019a8c80-1a2b-7c3d-8e4f-5a6b7c8d9e01",
};

const RIVERSIDE_APPROVAL = "019a8d22-3c4d-7e5f-8061-7c8d9e0f1a23";
const HILL_APPROVAL = "019a8c81-2b3c-7d4e-8f5a-6b7c8d9e0f02";

export const complaintIds = IDS;

export const harbour: Complaint = complaintOf({
  id: IDS.harbour,
  email_id: "019a8d28-8b9c-7d0e-9f1a-2b3c4d5e6f02",
  label: "Harbour Road, Old Town",
  state: "needs_reply",
  received_at: "2026-11-18T04:58:00Z",
  verdict: "degraded",
  message: {
    subject: "Fwd: Complaint, slow mobile data",
    text: "Customer [name] on [phone number] says mobile data has been slow every evening near Harbour Road, Old Town since Sunday. Can you check the network there?",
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
  coverage: {
    days_checked: ["2026-11-15", "2026-11-16", "2026-11-17"],
    days_missing: ["2026-11-18"],
  },
  cells: [nr04122, nr04123],
  findings: {
    summary:
      "One of the 2 cells serving the place has been below its normal since 15 Nov.",
    not_enough_data:
      "CellScribe has daily figures only, so it can't confirm a pattern at a time of day.",
  },
  draft: harbourDraft(),
  steps: stepsOf(
    ["drafted", "done", "2026-11-18T05:05:00Z"],
    ["checked", "done", "2026-11-18T05:05:00Z", "1 of 1 figure matches"],
    ["waiting", "to_do", null],
    ["approved", "to_do", null],
    ["sent", "to_do", null],
  ),
});

export const station: Complaint = complaintOf({
  id: IDS.station,
  email_id: "019a8d2f-6d7e-7f8a-9b9c-0d1e2f3a4b02",
  label: "Station Square",
  state: "checking",
  step: "checking_cells",
  received_at: "2026-11-18T05:37:00Z",
  message: {
    subject: "Fwd: Complaint, no signal at the station",
    text: "Customer [name] on [phone number] has had no signal at Station Square this morning.",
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
  window: { from_day: "2026-11-17", to_day: "2026-11-18", time_of_day: null },
  coverage: { days_checked: [], days_missing: [] },
});

const riversideBody =
  "Thank you for telling us about the dropped calls in Sector 7, Riverside.";

export const riverside: Complaint = complaintOf({
  id: IDS.riverside,
  email_id: "019a8d1e-3d4e-7f50-8b6c-7d8e9f0a1b23",
  label: "Sector 7, Riverside",
  state: "waiting_for_approval",
  received_at: "2026-11-18T04:05:00Z",
  verdict: "normal",
  message: {
    subject: "Fwd: Complaint, calls keep dropping",
    text: "Customer [name] on [phone number] says calls have dropped several times a day in Sector 7, Riverside since Monday.",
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
  cells: [nr00731],
  findings: {
    summary: "The cell serving the place has been normal on every day checked.",
    not_enough_data: null,
  },
  draft: {
    ...harbourDraft(),
    subject: "Re: Fwd: Complaint, calls keep dropping",
    body: [
      { kind: "paragraph", segments: [{ text: riversideBody }] },
      {
        kind: "paragraph",
        segments: [
          {
            text: "The cell serving the area was normal on every day we checked.",
          },
        ],
      },
    ],
    number_check: { matched: 0, total: 0, mismatches: [] },
    reply_id: RIVERSIDE_REPLY_ID,
    content_hash:
      "sha256:e75caf026a8e278fc631d830b65b6cde984a996955bd64f7d64048765149593f",
  },
  approval: approvalOf({ id: RIVERSIDE_APPROVAL }),
  steps: stepsOf(
    ["drafted", "done", "2026-11-18T04:22:00Z"],
    ["checked", "done", "2026-11-18T04:22:00Z", "No figures in the reply"],
    ["waiting", "current", "2026-11-18T04:40:00Z", RULE_LEAD],
    ["approved", "to_do", null],
    ["sent", "to_do", null],
  ),
});

export const hillPark: Complaint = complaintOf({
  id: IDS.hillPark,
  email_id: "019a8c7f-0a1b-7c2d-8e3f-4a5b6c7d8e03",
  label: "Hill Park",
  state: "sent",
  received_at: "2026-11-17T12:20:00Z",
  verdict: "outage_restored",
  message: {
    subject: "Fwd: Complaint, no service on 12 Nov",
    text: "Customer [name] on [phone number] had no service at Hill Park on 12 Nov.",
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
  window: { from_day: "2026-11-12", to_day: "2026-11-12", time_of_day: null },
  coverage: { days_checked: ["2026-11-12"], days_missing: [] },
  cells: [nr01741],
  outage_check: {
    source: "kpi_files",
    result_label: "An outage on NR_0174_1 on 12 Nov, restored the same day",
  },
  findings: {
    summary:
      "The cell serving the place had an outage on 12 Nov and is working again.",
    not_enough_data: null,
  },
  draft: {
    ...harbourDraft(),
    body: [
      {
        kind: "paragraph",
        segments: [{ text: "The outage on 12 Nov has been fixed." }],
      },
    ],
    number_check: { matched: 0, total: 0, mismatches: [] },
    reply_id: "019a8c80-4d5e-7f60-8a71-82930a4b5c06",
  },
  approval: approvalOf({
    id: HILL_APPROVAL,
    status: "decided",
    requested_at: "2026-11-17T12:40:00Z",
    decided_by: LEAD,
    decided_at: "2026-11-17T13:06:00Z",
    decision: "approved",
  }),
  steps: stepsOf(
    ["drafted", "done", "2026-11-17T12:30:00Z"],
    ["checked", "done", "2026-11-17T12:30:00Z", "No figures in the reply"],
    ["approved", "done", "2026-11-17T13:06:00Z"],
    ["sent", "done", "2026-11-17T13:06:00Z"],
  ),
  sent_at: "2026-11-17T13:06:00Z",
});

// Mock only: F8's four complaints of the reference morning: Harbour Road, Station Square, Riverside and Hill Park.
