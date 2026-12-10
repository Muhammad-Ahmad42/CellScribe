import type {
  CompliancePack,
  CompliancePackPage,
} from "../schemas/compliance-pack-schema";
import {
  coverNote,
  draftPack,
  PACK_IDS,
  rowOf,
  sentPack,
  waitingPack,
} from "./compliance-packs.fixtures";

const week45 = sentPack(
  PACK_IDS.week45,
  "Week 45 · availability and call drops for the regulator",
  "2026-11-03",
  "2026-11-09",
);

const week44 = sentPack(
  PACK_IDS.week44,
  "Week 44 · availability and call drops for the regulator",
  "2026-10-27",
  "2026-11-02",
);

const LINA = {
  id: "019a6e10-1111-7aaa-8bbb-000000000002",
  name: "Lina Haddad",
};
const decided = { ...LINA };
const editable = {
  ...coverNote,
  allowed_actions: ["edit" as const],
  withheld_actions: [],
};

function stateOf(state: CompliancePack["state"]): CompliancePack {
  return { ...structuredClone(waitingPack), state };
}

const rejected: CompliancePack = {
  ...stateOf("rejected"),
  approval: waitingPack.approval && {
    ...waitingPack.approval,
    status: "decided",
    decision: "rejected",
    waiting_for_you: false,
    decided_by: decided,
    decided_at: "2026-11-18T06:02:00Z",
    reason_label: "figure is wrong",
    allowed_actions: [],
  },
  cover_note: editable,
  allowed_actions: ["submit"],
};

const expired: CompliancePack = {
  ...stateOf("expired"),
  approval: waitingPack.approval && {
    ...waitingPack.approval,
    status: "expired",
    waiting_for_you: false,
    allowed_actions: [],
  },
  cover_note: editable,
  allowed_actions: ["submit"],
};

const building = { built_at: null, cover_note: null, kpis: [] };

const figureHeld: CompliancePack = {
  ...structuredClone(waitingPack),
  cover_note: {
    ...coverNote,
    body: coverNote.body.map((segment) =>
      "figure" in segment && segment.figure.text === "97.1%"
        ? { figure: { ...segment.figure, check: "held" as const } }
        : segment,
    ),
    number_check: {
      matched: 4,
      total: 5,
      mismatches: [{ figure: "97.1%", source_value: "97.4%" }],
    },
  },
  allowed_actions: ["reject"],
  withheld_actions: [
    {
      action: "approve",
      code: "figure_held",
      reason: "A figure doesn't match its source rows.",
      required_roles: [],
    },
  ],
};

const packs = [draftPack, waitingPack, week45, week44];

const list: CompliancePackPage = {
  data: packs.map(rowOf),
  next_cursor: null,
  default_pack_id: PACK_IDS.week46,
  stale: null,
};

export const compliancePacksFixtures = {
  list,
  empty: { ...list, data: [], default_pack_id: null },
  listStale: {
    ...list,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  },
  packs,
  waiting: waitingPack,
  draft: {
    ...stateOf("draft"),
    approval: null,
    cover_note: editable,
    allowed_actions: ["submit"],
  },
  sent: {
    ...week45,
    id: PACK_IDS.week46,
    label: waitingPack.label,
    period: waitingPack.period,
  },
  rejected,
  expired,
  generating: {
    ...stateOf("generating"),
    ...building,
    approval: null,
    allowed_actions: [],
  },
  failed: {
    ...stateOf("failed"),
    ...building,
    approval: null,
    trace_id: "3f9a1c7e5b2d4f6a8c0e1b3d5f7a9c2e",
    allowed_actions: [],
  },
  figureHeld,
} satisfies Record<
  string,
  CompliancePackPage | CompliancePack | CompliancePack[]
>;
// Mock only: G3's list of four packs and week 46 in each state, from Draft to Failed, and with a figure held back from its cover note.
