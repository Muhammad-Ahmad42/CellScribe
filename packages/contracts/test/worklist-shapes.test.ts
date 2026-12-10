import { describe, expect, it } from "vitest";

import type { components, operations } from "../generated/schema.ts";

type Schemas = components["schemas"];

const referenceDay = {
  id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
  day: "2026-11-17",
  state: "loaded",
  arrived_at: "2026-11-18T03:12:00Z",
  file_count: 4,
  cell_count: 956,
  health_score: 92,
  run: {
    id: "019a8c3a-4e65-7f76-b087-c19daebfc005",
    state: "done",
    finished_at: "2026-11-18T03:38:00Z",
    issue_counts: { all: 31, critical: 4, major: 11, minor: 16 },
  },
  partial: {
    files_loaded: 3,
    files_expected: 4,
    load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
  },
  stale: null,
} satisfies Schemas["LoadSummary"];

const notEnoughData = {
  id: "019a8c3e-8c45-7e63-a041-50ac7d9eb004",
  rank: 7,
  cell_name: "NR_0107_2",
  episode_name: null,
  kpi_name: "Call drop rate",
  unit: "%",
  value: 1.9,
  normal: 0.6,
  missing_reason: null,
  impact_count: 1204,
  impact_unit: "drops",
  likely_cause: null,
  severity: "major",
  trend: {
    values: [null, null, null, null, null, null, null, null, null, null, null, 0.7, 1.4, 1.9],
    band: { low: 0.4, high: 0.8 },
    episode_from: null,
  },
  note: {
    state: "none",
    none_reason: "not_enough_data",
    approver_name: null,
    waiting_for_you: false,
    figure_held: false,
  },
} satisfies Schemas["IssueRow"];

const noteBody = [
  { text: "PSCell change success on NR_0412_2 fell to " },
  { figure: { text: "51.5%", fact_id: "kpi_value.Q2hYv7Lk", check: "match" } },
] satisfies Schemas["Segment"][];

function figuresShown(segments: Schemas["Segment"][]): string[] {
  return segments.flatMap((segment) =>
    "figure" in segment && segment.figure.check === "match" ? [segment.figure.text] : [],
  );
}

const accept = {
  cause_code: "x2_link_fault",
  verdict: "accepted",
} satisfies Schemas["CauseLabelRequest"];

const tick = {
  action_ids: ["019a6f70-4c5d-7e6f-8a71-8293a4b5c6d7"],
} satisfies Schemas["NoteUpdate"];

const figureHeld = {
  action: "approve",
  code: "figure_held",
  reason: "A figure doesn't match its source rows.",
  required_roles: [],
} satisfies Schemas["WithheldAction"];

type NoteHeaders = operations["updateNote"]["parameters"]["header"];
type LabelHeaders = operations["labelIssueCause"]["parameters"]["header"];

const noteHeaders: NoteHeaders = { "If-Match": '"3"' };
const labelHeaders: LabelHeaders = { "Idempotency-Key": "6f1d2c9e-3b4a-4e5f-8a7b-9c0d1e2f3a4b" };

describe("the generated shapes of D1, E6 and D4", () => {
  it("type Home's load card with its run and a partial mark", () => {
    expect(referenceDay.run.issue_counts.all).toBe(31);
    expect(referenceDay.partial.files_loaded).toBeLessThan(referenceDay.partial.files_expected);
  });

  it("let a missing day be null in a trend, never 0", () => {
    expect(notEnoughData.trend.values.filter((value) => value === null)).toHaveLength(11);
    expect(notEnoughData.likely_cause).toBeNull();
  });

  it("narrow a note's text to its matched figures", () => {
    expect(figuresShown(noteBody)).toEqual(["51.5%"]);
  });

  it("type D4's writes with their bodies and headers", () => {
    expect(accept.verdict).toBe("accepted");
    expect(tick.action_ids).toHaveLength(1);
    expect(noteHeaders["If-Match"]).toBe('"3"');
    expect(labelHeaders["Idempotency-Key"]).toHaveLength(36);
  });

  it("carry a withheld action's code and reason", () => {
    expect(figureHeld.code).toBe("figure_held");
  });
});
// Tests that the generated D1, E6 and D4 types accept the specs' fixture shapes and narrow as builders need.
