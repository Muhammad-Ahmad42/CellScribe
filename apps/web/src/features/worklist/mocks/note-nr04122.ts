import type { Note, Segment } from "../lib/worklist-types";
import { ISSUE_NR04122 } from "./board-rows";
import { NOTE_NR04122 } from "./issue-nr04122";

export const APPROVAL_NR04122 = "019a8c42-8c33-7d44-9e55-af66b077c802";

export const figure = (text: string, factId: string): Segment => ({
  figure: { text, fact_id: factId, check: "match" },
});

export const NOTE_BODY: Segment[] = [
  { text: "PSCell change success on NR_0412_2 fell to " },
  figure("51.5%", "kpi_value.Q2hYv7Lk"),
  { text: " on 17 Nov, well below its normal " },
  figure("74.5%", "baseline.Lm3Rt8Wq"),
  { text: ". X2 setup success fell to " },
  figure("90.2%", "kpi_value.Rx8nT4Wd"),
  {
    text: " in the same hours, and an X2 link alarm has been active on the site since ",
  },
  figure("01:14", "alarm.Ht6Bd2Ka"),
  { text: ". " },
  figure("22", "count.Np5Xc1Ve"),
  {
    text: " other cells on ring R-12 show the same drop, so the shared transport link is the likely cause, not the radio.",
  },
];

export const waitingForYou: Note = {
  id: NOTE_NR04122,
  issue_id: ISSUE_NR04122,
  version: 3,
  state: "waiting",
  none_reason: null,
  body: NOTE_BODY,
  written_by: { kind: "model", name: "CellScribe", user_id: null },
  written_at: "2026-11-18T03:40:00Z",
  number_check: { matched: 5, total: 5, mismatches: [] },
  data_used: [
    "Daily KPI file, 17 Nov",
    "alarm log, 17 Nov",
    "this cell's 8-week normal",
  ],
  not_checked: [
    "Transport counters from the backhaul team; they were not in today's files",
  ],
  fallback: null,
  approval: {
    id: APPROVAL_NR04122,
    status: "pending",
    approver_name: "Muhammad Aziz",
    waiting_for_you: true,
    requested_at: "2026-11-18T03:40:00Z",
    content_hash:
      "sha256:4914e23374bb211e3dca0df7636fefffc7fedd94f1340ae81c7d6c07b7113e9b",
    decision: null,
    decided_by: null,
    decided_at: null,
    reason_label: null,
  },
  actions: [
    {
      id: "019a6f70-4c5d-7e6f-8a71-8293a4b5c6d7",
      title: "Check the X2 transport link on ring R-12",
      owner: "Transport team",
      reference: "procedure TR-07",
      selected: true,
      allowed: true,
      reason: null,
    },
    {
      id: "019a6f71-5d6e-7f80-9b82-93a4b5c6d7e8",
      title: "Hold parameter changes on the ring until the link is cleared",
      owner: "RAN optimisation",
      reference: null,
      selected: true,
      allowed: true,
      reason: null,
    },
    {
      id: "019a6f72-6e7f-7091-ac93-a4b5c6d7e8f9",
      title: "Raise a P1 ticket",
      owner: "NOC duty manager",
      reference: null,
      selected: false,
      allowed: false,
      reason: "Needs a named approver",
    },
  ],
  allowed_actions: ["edit", "approve", "reject", "select_actions"],
  withheld_actions: [],
};
// The reference note (D4 §4.1, the contract's NoteWaitingForYou): NR_0412_2's checked note waiting for the Manager, as drawn.
