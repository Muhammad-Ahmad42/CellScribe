import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type {
  ListDetail,
  ListMember,
  ListUse,
} from "../schemas/recipient-list-admin-schema";

export const YOU = { id: MEMBER.id, name: MEMBER.display_name };
export const ALI = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a77",
  name: "Ali Example",
};

export const LIST_IDS = {
  optimisation: "019a6f50-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  ran: "019a6f50-2b3c-7d4e-9f50-6b7c8d9e0f12",
  transport: "019a6f50-3c4d-7e5f-a061-7c8d9e0f1a23",
  regulator: "019a6f50-4d5e-7f60-b172-8d9e0f1a2b34",
} as const;

type MemberSeed = [string, string, string, boolean?];

const members = (seeds: MemberSeed[]): ListMember[] =>
  seeds.map(([name, address, day, optedOut]) => ({
    address,
    name,
    added_at: `${day}T06:00:00Z`,
    opted_out: optedOut ?? false,
  }));

export const membersFixtures: Record<string, ListMember[]> = {
  [LIST_IDS.optimisation]: members([
    ["Muhammad Aziz", "muhammad.aziz@example.com", "2026-09-02"],
    ["Sara Nasser", "sara.nasser@example.com", "2026-09-02", true],
    ["Omer Farooq", "omer.farooq@example.com", "2026-10-14"],
    ["NOC shift lead", "noc.shift@operator.example", "2026-11-12"],
  ]),
  [LIST_IDS.ran]: members([
    ["RAN optimisation", "ran.optimisation@operator.example", "2026-09-02"],
    ["Bilal Ahmed", "bilal.ahmed@example.com", "2026-09-20"],
    ["Zara Example", "zara.example@example.com", "2026-11-05"],
  ]),
  [LIST_IDS.transport]: members([
    ["Transport NOC", "transport.noc@operator.example", "2026-09-02"],
    ["Transport lead", "transport.lead@operator.example", "2026-10-28"],
  ]),
  [LIST_IDS.regulator]: members([
    ["Service quality desk", "quality.desk@regulator.example", "2026-10-01"],
  ]),
};

const usedBy = (
  kind: ListUse["kind"],
  id: string | null,
  label: string,
): ListUse => ({ kind, id, label });

const base = (id: string, name: string, version: number) => ({
  id,
  name,
  audience: "internal" as const,
  status: "approved" as const,
  member_count: membersFixtures[id]?.length ?? 0,
  change: null,
  version,
  allowed_actions: [],
  withheld_actions: [],
});

const SCHEDULE = "019a9a10-0a01-7b01-8c01-1d2e3f4a5b0";
const RULE = "019a9a20-0b01-7c01-8d01-2e3f4a5b6c0";

export const listFixtures: ListDetail[] = [
  {
    ...base(LIST_IDS.optimisation, "Optimisation team", 4),
    used_by: [
      usedBy("schedule", `${SCHEDULE}1`, "Daily KPI report"),
      usedBy("schedule", `${SCHEDULE}2`, "Weekly KPI report"),
      usedBy("schedule", `${SCHEDULE}3`, "Monthly KPI report"),
      usedBy(
        "alert_rule",
        `${RULE}1`,
        "South cluster · Call drop rate above 2%",
      ),
      usedBy("daily_reply", null, "Daily reply"),
    ],
    last_change: {
      applied_at: "2026-11-12T07:30:00Z",
      proposed_by: ALI,
      approved_by: YOU,
    },
  },
  {
    ...base(LIST_IDS.ran, "RAN optimisation", 3),
    used_by: [
      usedBy("schedule", `${SCHEDULE}4`, "North cluster weekly"),
      usedBy(
        "alert_rule",
        `${RULE}2`,
        "North cluster · PSCell change success below 70%",
      ),
    ],
    last_change: {
      applied_at: "2026-11-05T09:10:00Z",
      proposed_by: YOU,
      approved_by: ALI,
    },
  },
  {
    ...base(LIST_IDS.transport, "Transport team", 2),
    used_by: [
      usedBy("alert_rule", `${RULE}3`, "Central · Availability below 99%"),
    ],
    last_change: {
      applied_at: "2026-10-28T08:00:00Z",
      proposed_by: ALI,
      approved_by: YOU,
    },
  },
];

export const regulatorFixture: ListDetail = {
  ...base(LIST_IDS.regulator, "Regulator desk", 1),
  audience: "external",
  used_by: [],
  last_change: {
    applied_at: "2026-10-01T08:00:00Z",
    proposed_by: YOU,
    approved_by: ALI,
  },
};
// J11's list fixtures (J11 §6): North region's three internal lists and V1's external one, with their members and what uses them.
