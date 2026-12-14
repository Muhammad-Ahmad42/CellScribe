import {
  PACK_APPROVAL_ID,
  PACK_HASH,
} from "@/lib/approvals/mocks/outgoing.fixtures";
import { mockContentHash } from "@/lib/mock";

import type {
  CompliancePack,
  CompliancePackRow,
  CoverNote,
  PackKpi,
} from "../schemas/compliance-pack-schema";

export const PACK_IDS = {
  week46: "019a8d16-7d8e-7f90-a1b2-c3d4e5f60718",
  handover: "019a8e50-1a2b-7c3d-8e4f-5a6b7c8d9e02",
  week45: "019a8e50-1a2b-7c3d-8e4f-5a6b7c8d9e03",
  week44: "019a8e50-1a2b-7c3d-8e4f-5a6b7c8d9e04",
} as const;

const percent = (code: string, name: string, better: "higher" | "lower") => ({
  code,
  name,
  unit: "%",
  better,
});

export const packKpis: PackKpi[] = [
  {
    slot: 1,
    kpi: percent("availability", "Cell availability", "higher"),
    threshold: 99,
    result: 98.4,
    gap: -0.6,
    status: "below",
    reason: null,
  },
  {
    slot: 3,
    kpi: percent("call_drop_rate", "Call drop rate", "lower"),
    threshold: 1,
    result: 0.7,
    gap: 0.3,
    status: "meets",
    reason: null,
  },
  {
    slot: 4,
    kpi: percent("ho_sr", "Handover success rate", "higher"),
    threshold: 98,
    result: null,
    gap: null,
    status: "not_enough_data",
    reason: "Too few days of data in the period",
  },
];

const figure = (text: string, fact: string) => ({
  figure: { text, fact_id: `aggregate.${fact}`, check: "match" as const },
});

export const coverNote: CoverNote = {
  id: "019a8e52-3c4d-7e5f-8a6b-7c8d9e0f1a01",
  body: [
    { text: "Week 46 availability was " },
    figure("98.4%", "Wk46Av"),
    { text: " against the regulator's " },
    figure("99.0%", "Wk46AvTh"),
    { text: ", pulled down most by NR_0388_1 at " },
    figure("97.1%", "Nr0388Av"),
    { text: ". The call drop rate was " },
    figure("0.7%", "Wk46Cdr"),
    { text: ", within the " },
    figure("1.0%", "Wk46CdrTh"),
    {
      text: " limit. Handover success had too few days of data in the period to report.",
    },
  ],
  written_by: { kind: "model", name: "CellScribe", user_id: null },
  written_at: "2026-11-18T03:45:00Z",
  number_check: { matched: 5, total: 5, mismatches: [] },
  data_used: ["Weekly KPI file, week 46", "Outage log, week 46"],
  not_checked: ["Handover success; too few days of data in the period"],
  version: 2,
  allowed_actions: [],
  withheld_actions: [
    {
      action: "edit",
      code: "waiting_for_approval",
      reason: "The pack is waiting for approval. Editing needs a new approval.",
      required_roles: [],
    },
  ],
};

export const waitingPack: CompliancePack = {
  id: PACK_IDS.week46,
  label: "Week 46 · availability and call drops for the regulator",
  period: { from: "2026-11-10", to: "2026-11-16" },
  built_at: "2026-11-18T03:45:00Z",
  sent_at: null,
  table_count: 12,
  state: "waiting",
  recipients: [{ kind: "list", label: "Regulator desk", count: 3 }],
  approver_label: "A manager",
  approval: {
    id: PACK_APPROVAL_ID,
    status: "pending",
    decision: null,
    requested_at: "2026-11-18T05:25:00Z",
    waiting_for_you: true,
    decided_by: null,
    decided_at: null,
    reason_label: null,
    allowed_actions: ["approve", "reject"],
  },
  content_hash: PACK_HASH,
  kpis: packKpis,
  cover_note: coverNote,
  partial: null,
  stale: null,
  trace_id: null,
  allowed_actions: ["approve", "reject"],
  withheld_actions: [],
};

function otherPack(id: string, label: string, from: string, to: string) {
  const built = `${to.slice(0, 8)}${String(Number(to.slice(8)) + 2).padStart(2, "0")}T03:45:00Z`;
  return {
    ...structuredClone(waitingPack),
    id,
    label,
    period: { from, to },
    built_at: built,
    content_hash: mockContentHash(id),
  };
}

export const sentPack = (
  id: string,
  label: string,
  from: string,
  to: string,
) => {
  const pack = otherPack(id, label, from, to);
  const decidedAt = pack.built_at.replace("03:45", "06:10");
  return {
    ...pack,
    state: "sent",
    sent_at: decidedAt,
    approval: pack.approval && {
      ...pack.approval,
      id: `${id.slice(0, -2)}a1`,
      status: "decided",
      decision: "approved",
      waiting_for_you: false,
      decided_by: {
        id: "019a6e10-1111-7aaa-8bbb-000000000002",
        name: "Lina Haddad",
      },
      decided_at: decidedAt,
      allowed_actions: [],
    },
    allowed_actions: [],
  } satisfies CompliancePack;
};

export const draftPack: CompliancePack = {
  ...otherPack(
    PACK_IDS.handover,
    "Week 46 · handover and accessibility for the regulator",
    "2026-11-10",
    "2026-11-16",
  ),
  built_at: "2026-11-18T03:50:00Z",
  state: "draft",
  approval: null,
  approver_label: "A manager",
  cover_note: { ...coverNote, allowed_actions: ["edit"], withheld_actions: [] },
  allowed_actions: ["submit"],
};

export const rowOf = (pack: CompliancePack): CompliancePackRow => ({
  id: pack.id,
  label: pack.label,
  period: pack.period,
  state: pack.state,
  built_at: pack.built_at,
});
// Mock only: G3's packs as the contract example has them, with E7's IDs: week 46 waiting, its handover pack as a draft, its cover note.
