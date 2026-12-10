import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];
type Accepts<T, V> = [V] extends [T] ? true : false;

const LOAD = "019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8";

const missingValue = {
  id: "kpi_value.Mv4Rn8Tb",
  kind: "kpi_value",
  value: null,
  unit: "%",
  missing_reason: { code: "zero_division", text: "/0 in the source" },
} satisfies Pick<Schemas["Fact"], "id" | "kind" | "value" | "unit" | "missing_reason">;

const rows = {
  columns: [
    { key: "cell", unit: null, numeric: false },
    { key: "availability", unit: "%", numeric: true },
  ],
  data: [
    {
      file_row: 14205,
      load_id: LOAD,
      values: { cell: "NR_0533_1", availability: null },
      missing: { availability: "zero_division" },
      marks: ["partial_hour"],
    },
  ],
  total: 1,
  next_cursor: null,
  removed_at: null,
  kept_for_days: null,
} satisfies Schemas["FactRowPage"];

const removed = {
  type: "/problems/fact-removed",
  title: "No longer kept",
  status: 410,
  removed_at: "2026-11-10T00:00:00Z",
} satisfies Schemas["GoneProblem"];

const reject = {
  cause_code: "x2_link_fault",
  verdict: "rejected",
  right_cause_code: "missing_neighbour",
  note: "The transport team confirmed the link was healthy overnight.",
} satisfies Schemas["CauseLabelRequest"];

const notSure = { cause_code: "x2_link_fault", verdict: "not_sure" } satisfies Schemas["CauseLabelRequest"];

const byOther = {
  cause_code: "x2_link_fault",
  verdict: "rejected",
  right_cause_code: "missing_neighbour",
  by_name: "Sara Nasser",
  by_you: false,
  at: "2026-11-18T04:58:00Z",
} satisfies Schemas["CauseLabel"];

const causeList = {
  data: [{ code: "transport", name: "Transport", causes: [{ code: "x2_link_fault", name: "X2 link degraded" }] }],
  next_cursor: null,
} satisfies Schemas["CauseFamilyPage"];

const uncounted = {
  id: "019a6f61-4c5d-7e6f-9a71-8293a4b5c6d7",
  code: "power_loss",
  family: "power",
  name: "Site power loss",
  kpis: [{ kpi_name: "Availability", condition: "Below 90%" }],
  fired_cells_today: null,
  fired_90d: null,
  last_fired_day: null,
  counts_missing: { code: "not_counted", text: "Couldn't count this rule." },
  version: 1,
} satisfies Schemas["FaultSignature"];

const raised = {
  id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
  cell_name: "NR_0412_2",
  kpi_name: "PSCell change success",
  severity: "critical",
  day: "2026-11-17",
} satisfies Schemas["SignatureIssue"];

const northCluster = {
  id: "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60",
  kind: "cluster",
  name: "North cluster",
  cell_count: 214,
} satisfies Schemas["Group"];

const pscell = {
  slot: 5,
  code: "pscell_change_sr",
  name: "PSCell change success",
  unit: "%",
  better: "higher",
} satisfies Schemas["KpiDefinition"];

type FileQuery = operations["downloadReportFile"]["parameters"]["query"];
type LabelHeaders = operations["labelIssueCause"]["parameters"]["header"];

const darkPdf: FileQuery = { format: "pdf", theme: "dark" };
const excel: FileQuery = { format: "xlsx" };
const labelHeaders: LabelHeaders = { "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b" };

const familyIsFixed: Accepts<Schemas["FaultSignature"]["family"], "radio"> = false;
const lookIsLightOrDark: Accepts<NonNullable<FileQuery["theme"]>, "sepia"> = false;

describe("the generated shapes of O5, O8, D7, O9 and the catalogue", () => {
  it("let a fact's missing value be null with its reason, never 0", () => {
    expect(missingValue.value).toBeNull();
    expect(missingValue.missing_reason.code).toBe("zero_division");
  });

  it("type a source row's missing value with its code and the row's marks", () => {
    expect(rows.data[0]?.values.availability).toBeNull();
    expect(rows.data[0]?.missing.availability).toBe("zero_division");
  });

  it("answer a removed fact with 410 and when it was removed", () => {
    expect(removed.removed_at).toBe("2026-11-10T00:00:00Z");
  });

  it("type O8's rejection with the right cause, Not sure yet on its own, and the label's author and time", () => {
    expect(reject.right_cause_code).toBe("missing_neighbour");
    expect(notSure.verdict).toBe("not_sure");
    expect(byOther.by_you).toBe(false);
    expect(labelHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("type the cause list by family, for O8's other cause", () => {
    expect(causeList.data[0]?.causes[0]?.code).toBe("x2_link_fault");
  });

  it("type D7's rules with missing counts as null, never 0, and the issues a rule raised", () => {
    expect(uncounted.fired_cells_today).toBeNull();
    expect(uncounted.counts_missing.code).toBe("not_counted");
    expect(raised.severity).toBe("critical");
    expect(familyIsFixed).toBe(false);
  });

  it("type E2's groups and KPI catalogue", () => {
    expect(northCluster.cell_count).toBe(214);
    expect(pscell.slot).toBe(5);
  });

  it("ask O9's file with a format and, for a PDF, a light or dark look", () => {
    expect(darkPdf.theme).toBe("dark");
    expect(excel.theme).toBeUndefined();
    expect(lookIsLightOrDark).toBe(false);
  });
});
// Tests that the generated O5, O8, D7, O9 and catalogue types accept the specs' shapes and refuse what the contract does not allow.
