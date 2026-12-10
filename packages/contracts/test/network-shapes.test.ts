import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];
type WorklistItem = Schemas["WorklistPage"]["data"][number];

const kpi = { code: "pscell_change_sr", name: "PSCell change success", unit: "%", better: "higher" } satisfies Schemas["KpiRef"];
const trend = { values: [74.5, null, 51.5], band: { low: 71.8, high: 77.2 }, episode_from: "2026-11-16" } satisfies Schemas["Spark"];

const missingValue = {
  kind: "issue",
  id: "019a8c3e-8c45-7e63-a041-50ac7d9eb006",
  rank: 7,
  cell: { id: 4533, name: "NR_0533_1", site: "0533", sector: 1, band: "n78" },
  kpi,
  value: null,
  normal: 74.5,
  missing_reason: { code: "zero_division", text: "/0 in the source" },
  coverage: null,
  trend,
  likely_cause: null,
  cause_state: "none",
  impact_count: null,
  impact_unit: null,
  severity: "minor",
  triage: {
    issue_id: "019a8c3e-8c45-7e63-a041-50ac7d9eb006",
    state: "new",
    assignee: null,
    dismiss_reason: null,
    version: 1,
    allowed_actions: [],
    withheld_actions: [{ action: "assign", code: "missing_capability", reason: "Needs the Engineer role.", required_roles: ["Engineer"] }],
  },
} satisfies Schemas["WorklistIssueRow"];

const watchAll = {
  items: [{ issue_id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01", version: 3 }],
  episode_ids: ["019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01"],
  change: { state: "watching", assignee_id: null, dismiss_reason: null },
} satisfies Schemas["IssueTriageBatch"];

const notEnoughHistory = {
  cell: { id: 4901, name: "NR_0901_1", site: "0901", band: null, groups: [] },
  kpi: { code: "dl_throughput", name: "Downlink throughput", unit: "Mbps", direction: "falling" },
  weeks_to_congestion: null,
  congestion_on: null,
  reason: "not_enough_history",
  last_data_on: "2026-11-17",
  now: 52.1,
  limit: 30,
  change_per_week: null,
  trend: { grain: "week", points: [{ period_start: "2026-11-16", value: 52.1 }] },
  projection: [],
  next_hour: null,
} satisfies Schemas["Forecast"];

function rowLabel(item: WorklistItem): string {
  return item.kind === "episode" ? `Episode · ${item.cell_count} cells` : item.cell.name;
}

type TriageHeaders = operations["updateIssueTriage"]["parameters"]["header"];
type CorrectHeaders = operations["correctCell"]["parameters"]["header"];
type WorklistQuery = NonNullable<operations["listWorklist"]["parameters"]["query"]>;

const triageHeaders: TriageHeaders = { "If-Match": '"3"', "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b" };
const correctHeaders: CorrectHeaders = { "If-Match": '"2"', "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4c" };
const query: WorklistQuery = { day: "2026-11-17", sort: "-impact", band: ["n78", "n41"], severity: ["critical", "major"] };

describe("the generated shapes of D2, D3, D5, D6, D8 and J9", () => {
  it("keep a missing value null with its reason, never 0", () => {
    expect(missingValue.value).toBeNull();
    expect(missingValue.missing_reason.code).toBe("zero_division");
  });

  it("narrow a worklist row on its kind", () => {
    expect(rowLabel(missingValue)).toBe("NR_0533_1");
  });

  it("send one triage for issues and episodes, with each issue's version", () => {
    expect(watchAll.items[0]?.version).toBe(3);
    expect(watchAll.episode_ids).toHaveLength(1);
  });

  it("leave a forecast's projection empty with its reason", () => {
    expect(notEnoughHistory.projection).toEqual([]);
    expect(notEnoughHistory.reason).toBe("not_enough_history");
  });

  it("take If-Match and Idempotency-Key on the two writes, and lists for O15's filters", () => {
    expect(triageHeaders["If-Match"]).toBe('"3"');
    expect(correctHeaders["If-Match"]).toBe('"2"');
    expect(query.band).toEqual(["n78", "n41"]);
  });
});
// Tests that the generated D2, D3, D5, D6, D8 and J9 types accept the specs' shapes and narrow as builders need.
