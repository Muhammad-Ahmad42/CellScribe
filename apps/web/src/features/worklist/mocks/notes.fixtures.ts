import type { Note, NoteApproval, NotePage } from "../lib/worklist-types";
import { CHECKED_AT } from "./issue-pages.fixtures";
import { figure, NOTE_BODY, waitingForYou } from "./note-nr04122";
import { waitingRun17Nov } from "./notes-waiting.fixtures";

export const ME = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

const pending = waitingForYou.approval as NoteApproval;

const decided = (approval: Partial<NoteApproval>): NoteApproval => ({
  ...pending,
  status: "decided",
  waiting_for_you: false,
  decided_by: ME,
  decided_at: "2026-11-18T05:41:00Z",
  ...approval,
});

const closed = {
  allowed_actions: [],
  withheld_actions: [],
} satisfies Partial<Note>;

const withheld = (code: "assigned_elsewhere" | "figure_held", reason: string) =>
  (["approve", "reject"] as const)
    .filter((action) => code === "assigned_elsewhere" || action === "approve")
    .map((action) => ({ action, code, reason, required_roles: [] }));

const waitingForOthers: Note = {
  ...waitingForYou,
  approval: {
    ...pending,
    approver_name: "RAN optimisation",
    waiting_for_you: false,
  },
  allowed_actions: ["edit", "select_actions"],
  withheld_actions: withheld(
    "assigned_elsewhere",
    "This note waits for RAN optimisation.",
  ),
};

const figureHeld: Note = {
  ...waitingForYou,
  body: NOTE_BODY.map((part) =>
    "figure" in part && part.figure.text === "90.2%"
      ? { figure: { ...part.figure, check: "held" } }
      : part,
  ),
  number_check: {
    matched: 4,
    total: 5,
    mismatches: [{ figure: "90.2%", source_value: "92.0%" }],
  },
  allowed_actions: ["edit", "reject", "select_actions"],
  withheld_actions: withheld(
    "figure_held",
    "A figure doesn't match its source rows.",
  ),
};

const none = (reason: "not_enough_data" | "minor"): Note => ({
  ...waitingForYou,
  ...closed,
  state: "none",
  none_reason: reason,
  body: [],
  number_check: { matched: 0, total: 0, mismatches: [] },
  data_used: [],
  not_checked: [],
  approval: null,
  actions: [],
});

const waitingForYouMvp: Note = {
  ...waitingForYou,
  body: [
    { text: "PSCell change success on NR_0412_2 fell to " },
    figure("51.5%", "kpi_value.Q2hYv7Lk"),
    { text: " on 17 Nov, well below its normal " },
    figure("74.5%", "baseline.Lm3Rt8Wq"),
    { text: ". X2 setup success fell to " },
    figure("90.2%", "kpi_value.Rx8nT4Wd"),
    { text: " on the same day. " },
    figure("22", "count.Np5Xc1Ve"),
    {
      text: " other cells in episode R-12 show the same drop, so the shared transport link is the likely cause, not the radio.",
    },
  ],
  number_check: { matched: 4, total: 4, mismatches: [] },
  data_used: ["Daily KPI file, 17 Nov", "this cell's 8-week normal"],
  not_checked: [
    "Busy hour: no hourly data in this file",
    "alarms: no alarm log loaded",
    "transport counters from the backhaul team",
  ],
  actions: [
    {
      ...waitingForYou.actions[0]!,
      title: "Check the X2 transport link shared by episode R-12",
    },
    {
      ...waitingForYou.actions[1]!,
      title: "Hold parameter changes on these cells until the link is cleared",
    },
  ],
};

export const notesFixtures = {
  waitingForYou,
  waitingForYouMvp,
  waitingForOthers,
  approved: {
    ...waitingForYou,
    ...closed,
    state: "approved",
    approval: decided({ decision: "approved" }),
  },
  rejected: {
    ...waitingForYou,
    ...closed,
    state: "rejected",
    approval: decided({ decision: "rejected", reason_label: "cause is wrong" }),
  },
  expired: {
    ...waitingForYou,
    ...closed,
    state: "expired",
    approval: decided({ status: "expired", decided_by: null }),
  },
  edited: {
    ...waitingForYou,
    version: 4,
    written_by: { kind: "person", name: ME.name, user_id: ME.id },
  },
  figureHeld,
  fallback: {
    ...waitingForYou,
    body: [],
    fallback: {
      sentence:
        "CellScribe couldn't write this note so every figure matches; here are the facts.",
      facts: [
        {
          label: "PSCell change success on 17 Nov",
          value: 51.5,
          unit: "%",
          fact_id: "kpi_value.Q2hYv7Lk",
        },
        {
          label: "Normal for this cell",
          value: 74.5,
          unit: "%",
          fact_id: "baseline.Lm3Rt8Wq",
        },
        {
          label: "X2 setup success on 17 Nov",
          value: 90.2,
          unit: "%",
          fact_id: "kpi_value.Rx8nT4Wd",
        },
      ],
    },
  },
  noneNotEnoughData: none("not_enough_data"),
  noneMinor: none("minor"),
  waitingRun17Nov,
  waitingNone: { checked_at: CHECKED_AT, data: [], next_cursor: null },
} satisfies Record<string, Note | NotePage>;
// D4's note fixtures (D4 §6) in every state, and E6's waiting notes (E6 §6): the run's six, and none.
