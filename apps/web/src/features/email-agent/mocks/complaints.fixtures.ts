import type { Complaint } from "../schemas/complaint-schema";
import {
  approvalOf,
  CARE_LEAD,
  RULE_LEAD,
  RULE_MANAGER,
  stepsOf,
} from "./complaints-base";
import { harbour, hillPark, riverside, station } from "./complaints-main";
import { canalStreet, oldFortGate } from "./complaints-more";

export interface ComplaintsFixture {
  approver_label: string;
  rule_label: string;
  items: Complaint[];
}

const lead = { approver_label: CARE_LEAD, rule_label: RULE_LEAD };
const mine = [harbour, station, riverside, hillPark];
const LONG_COUNT = 60;

function numbered(index: number): Complaint {
  const hex = index.toString(16).padStart(4, "0");
  const base = [harbour, station, riverside, hillPark][index % 4] ?? harbour;
  return {
    ...base,
    id: `019a8e00-${hex}-7000-8000-000000000000`,
    label: `${base.label} ${index + 1}`,
    place: { ...base.place, text: `${base.label} ${index + 1}` },
    received_at: new Date(
      Date.parse(base.received_at) - index * 60_000,
    ).toISOString(),
  };
}

const AT = "2026-11-18T05:06:00Z";

function straightToApproval(each: Complaint): Complaint {
  const unassigned = { ...each, assignee: null };
  if (each.state !== "needs_reply") return unassigned;
  const id = `${each.id.slice(0, -1)}f`;
  return {
    ...unassigned,
    state: "waiting_for_approval",
    approval: approvalOf({ id, requested_by: null, requested_at: AT }),
    steps: stepsOf(
      ["drafted", "done", AT],
      ["checked", "done", AT],
      ["waiting", "current", AT, RULE_MANAGER],
      ["approved", "to_do", null],
      ["sent", "to_do", null],
    ),
  };
}

const nobody = (items: readonly Complaint[]): Complaint[] =>
  items.map(straightToApproval);

export const complaintsFixtures = {
  assignedToMe: { ...lead, items: mine },
  all: { ...lead, items: [...mine, canalStreet, oldFortGate] },
  long: {
    ...lead,
    items: Array.from({ length: LONG_COUNT }, (_, index) => numbered(index)),
  },
  empty: { ...lead, items: [] },
  nobodyNamed: {
    approver_label: "A manager",
    rule_label: RULE_MANAGER,
    items: nobody([...mine, canalStreet, oldFortGate]),
  },
} satisfies Record<string, ComplaintsFixture>;

export type ComplaintsFixtureName = keyof typeof complaintsFixtures;
// Mock only: F8's lists: the care agent's four, all six for Readers, 60 for paging, none, and the six with nobody named to take them.
