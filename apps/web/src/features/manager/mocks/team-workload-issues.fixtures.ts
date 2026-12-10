import type { PersonRef } from "../schemas/team-workload-schema";

export const UNASSIGNED = "unassigned";
export const CHECKED_AT = "2026-11-18T05:40:00Z";

export const OMER: PersonRef = {
  id: "019a6e8f-7c32-7d42-8e52-6f62a72b8293",
  name: "Omer Farooq",
};
export const SARA: PersonRef = {
  id: "019a6e8d-5a10-7b20-8c30-4d40e50f6071",
  name: "Sara Nasser",
};
export const BILAL: PersonRef = {
  id: "019a6e8e-6b21-7c31-8d41-5e51f61a7182",
  name: "Bilal Ahmed",
};
export const MUHAMMAD: PersonRef = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

export const PEOPLE: readonly PersonRef[] = [OMER, SARA, BILAL, MUHAMMAD];

export type SeedIssue = {
  id: string;
  cell: { id: number; name: string };
  kpi: { code: string; name: string };
  severity: "critical" | "major" | "minor";
  hoursAgo: number;
  owner: string;
};

const KPIS = [
  { code: "pscell_change_sr", name: "PSCell change success" },
  { code: "rrc_setup_sr", name: "RRC setup success" },
  { code: "call_drop_rate", name: "Call drop rate" },
  { code: "ho_sr", name: "Handover success" },
  { code: "dl_throughput", name: "Downlink throughput" },
  { code: "sgnb_add_sr", name: "SgNB addition success" },
] as const;

const SEVERITIES = ["major", "minor", "minor"] as const;

const issueId = (n: number) =>
  `019a8c3e-5f12-7b40-9c1e-2d7f4a6b${String(n).padStart(4, "0")}`;

function seed(
  n: number,
  cell: string,
  kpi: number,
  severity: SeedIssue["severity"],
  hoursAgo: number,
  owner: string,
): SeedIssue {
  return {
    id: issueId(n),
    cell: { id: 4000 + n, name: cell },
    kpi: KPIS[kpi % KPIS.length] ?? KPIS[0],
    severity,
    hoursAgo,
    owner,
  };
}

const HELD: readonly SeedIssue[] = [
  seed(1, "NR_0412_2", 0, "critical", 48, OMER.id),
  seed(2, "NR_0412_1", 1, "major", 40, OMER.id),
  seed(3, "LTE_0731_1", 2, "major", 30, OMER.id),
  seed(4, "NR_0518_3", 3, "minor", 20, OMER.id),
  seed(5, "NR_0206_2", 4, "minor", 12, OMER.id),
  seed(6, "LTE_0731_2", 2, "minor", 6, OMER.id),
  seed(7, "NR_0903_1", 5, "major", 5, SARA.id),
  seed(8, "NR_0903_2", 5, "minor", 4, SARA.id),
  seed(9, "LTE_1102_1", 2, "minor", 3, SARA.id),
  seed(10, "LTE_1102_3", 2, "minor", 2, SARA.id),
  seed(11, "NR_0640_1", 0, "major", 26, BILAL.id),
  seed(12, "NR_0640_2", 3, "minor", 20, BILAL.id),
  seed(13, "LTE_0455_2", 1, "minor", 8, BILAL.id),
];

const OPEN_CELLS = [
  "NR_0101_1",
  "NR_0101_2",
  "NR_0102_1",
  "NR_0215_3",
  "NR_0217_1",
  "NR_0330_2",
  "NR_0331_1",
  "NR_0418_2",
  "LTE_0501_1",
  "LTE_0502_2",
  "LTE_0610_3",
  "LTE_0611_1",
  "LTE_0724_2",
  "LTE_0725_1",
  "LTE_0840_3",
  "LTE_0841_1",
  "LTE_0955_2",
  "LTE_0956_3",
];

const OPEN: readonly SeedIssue[] = OPEN_CELLS.map((cell, index) =>
  seed(
    20 + index,
    cell,
    index,
    SEVERITIES[index % SEVERITIES.length] ?? "minor",
    25 - index,
    UNASSIGNED,
  ),
);

export const seedIssues: readonly SeedIssue[] = [...HELD, ...OPEN];
// H2's mock issues (H2 §6): 13 held by Omer, Sara and Bilal and 18 not assigned, 31 open in all, each with how long it has waited.
