import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const kpi = { code: "pscell_change_sr", name: "PSCell change success", unit: "%", better: "higher" } satisfies Schemas["KpiRef"];

const segments = [
  { text: "PSCell change success on NR_0412_2 fell to " },
  { fact_id: "kpi_value.Q2hYv7Lk" },
] satisfies Schemas["AnswerSegment"][];

const facts = [
  {
    id: "kpi_value.Q2hYv7Lk",
    kind: "kpi_value",
    label: "PSCell change success, 17 Nov",
    value: 51.5,
    unit: "%",
    at: null,
    missing_reason: null,
    cell: { id: 4182, name: "NR_0412_2" },
    period: { grain: "day", from: "2026-11-16T21:00:00Z", to: "2026-11-17T21:00:00Z" },
    sources: [{ file: "kpi_daily_17nov.csv", row: 14220, rows: null, load_id: null }],
  },
] satisfies Schemas["AnswerFact"][];

const citations = [
  { kind: "cell", id: 4182, name: "NR_0412_2" },
  { kind: "document", id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e01", title: "Transport fault handling procedure" },
] satisfies Schemas["AnswerCitation"][];

const plannedChange = {
  summary: "Tilt +2° on NR_0291_3",
  cell_ids: [4291],
  status: "planned",
  done_at: null,
  planned_at: "2026-11-20T04:00:00Z",
  window_days: 3,
  rollback: null,
  ticket_ref: null,
  target_kpi: "pscell_change_sr",
} satisfies Schemas["ChangeCreate"];

const tooFewSamples = {
  kpi,
  kind: "rate",
  role: "guard",
  before: null,
  after: null,
  difference: null,
  difference_unit: "points",
  test: "two_proportion",
  p_value: null,
  samples: { before: 12, after: 4, unit: "attempts" },
  result: "not_enough_data",
} satisfies Schemas["VerificationKpi"];

const handoverMissing = {
  slot: 4,
  kpi: { code: "ho_sr", name: "Handover success", unit: "%", better: "higher" },
  threshold: 98,
  result: null,
  gap: null,
  status: "not_enough_data",
  reason: "Too few days of data in the period",
} satisfies Schemas["PackKpi"];

const notAssigned = {
  kind: "not_assigned",
  person: null,
  open_issues: 18,
  notes_waiting: 0,
  approvals_waiting: 0,
  longest_wait: { since: "2026-11-17T05:40:00Z", kind: "issue" },
  approval_turnaround_min: null,
} satisfies Schemas["WorkloadRow"];

const addAnswer = { add_answer: "019a8e30-1a2b-7c3d-8e4f-5a6b7c8d9e01" } satisfies Schemas["NoteUpdate"];

type AcceptHeaders = operations["acceptVerification"]["parameters"]["header"];
type CoverNoteHeaders = operations["updateCoverNote"]["parameters"]["header"];
type OperationsQuery = NonNullable<operations["getOperations"]["parameters"]["query"]>;

const acceptHeaders: AcceptHeaders = { "If-Match": '"1"', "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4d" };
const coverNoteHeaders: CoverNoteHeaders = { "If-Match": '"2"', "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4e" };
const period: OperationsQuery = { period: "30d" };

function citationLabel(citation: Schemas["AnswerCitation"]): string {
  if (citation.kind === "issue") return `Issue · ${citation.cell_name}`;
  return citation.kind === "cell" ? citation.name : citation.title;
}

describe("the generated shapes of D9 to D12, G3 and H1 to H3", () => {
  it("give an answer's figures only as facts, each with its value, unit and source", () => {
    const ids = new Set(facts.map((fact) => fact.id));
    const figureIds = segments.flatMap((segment) => ("fact_id" in segment && segment.fact_id ? [segment.fact_id] : []));
    expect(figureIds).toEqual(["kpi_value.Q2hYv7Lk"]);
    expect(figureIds.every((id) => ids.has(id))).toBe(true);
    expect(segments.some((segment) => "fact_id" in segment && "text" in segment)).toBe(false);
    expect(facts[0]?.sources[0]?.row).toBe(14220);
  });

  it("narrow a citation on its kind", () => {
    expect(citations.map(citationLabel)).toEqual(["NR_0412_2", "Transport fault handling procedure"]);
  });

  it("register a planned change with no done time", () => {
    expect(plannedChange.done_at).toBeNull();
    expect(plannedChange.planned_at).not.toBeNull();
  });

  it("keep figures null, never 0, when a KPI has too few samples or no result", () => {
    expect(tooFewSamples.before).toBeNull();
    expect(handoverMissing.result).toBeNull();
    expect(handoverMissing.reason).toBe("Too few days of data in the period");
  });

  it("name no person on the Not assigned row", () => {
    expect(notAssigned.person).toBeNull();
  });

  it("take If-Match and Idempotency-Key on the acceptance and the cover note, and H3's period", () => {
    expect(acceptHeaders["If-Match"]).toBe('"1"');
    expect(coverNoteHeaders["If-Match"]).toBe('"2"');
    expect(period.period).toBe("30d");
    expect(addAnswer.add_answer).toMatch(/^019a8e30/);
  });
});
// Tests that the generated D9 to D12, G3 and H1 to H3 types accept the specs' shapes and keep figures grounded.
