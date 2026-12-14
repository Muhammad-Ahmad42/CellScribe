import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  aiSpendStateValues,
  type components,
  type operations,
} from "../generated/schema.ts";

type Schemas = components["schemas"];

const openapi = new URL("../openapi/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, openapi), "utf8");
const flat = (name: string) => read(name).replace(/\s+/g, " ");
const schemaFiles = readdirSync(new URL("schemas/", openapi)).filter((name) => name.endsWith(".yaml"));
const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

const decided: operations["updateNote"]["responses"][409]["content"]["application/problem+json"] = {
  type: "/problems/approval-already-decided",
  title: "Already decided",
  status: 409,
  trace_id: TRACE,
};
const superseded: operations["updateNote"]["responses"][409]["content"]["application/problem+json"] = {
  type: "/problems/issue-superseded",
  title: "Replaced by a newer analysis",
  status: 409,
  trace_id: TRACE,
};
const noApproval = {
  id: "019a8c41-7b22-7c33-8d44-9e55af66b701",
  issue_id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
  cell_name: "NR_0412_2",
  kpi_short_name: "PSCell change",
  number_check: { matched: 5, total: 5, held_back: 0 },
  approver_name: null,
  waiting_for_you: false,
  requested_at: null,
} satisfies Schemas["NoteListItem"];
const strayFigure = { matched: 2, total: 3, mismatches: [{ figure: "58%", source_value: null }] } satisfies Schemas["NumberCheck"];
const textInColumn = { file_row: 14206, load_id: "019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8", values: { x: null }, missing: { x: "not_a_number" }, marks: [] } satisfies Schemas["FactRow"];
const withheld: operations["decideApproval"]["responses"][403]["content"]["application/problem+json"] = {
  type: "/problems/figure-held",
  title: "A figure is held back",
  status: 403,
};
const jobEvent = { type: "job.progress", resource_type: "audit_chain", resource_id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10", version: null } satisfies Schemas["LiveEvent"];
const causeEvent = { type: "cause.labelled", resource_type: "cause", resource_id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01", version: null } satisfies Schemas["LiveEvent"];

describe("batch 5.4 contract: notes, facts and the spend meter", () => {
  it("answers updateNote 409 for a decided or replaced note, and 422 for add_answer until 5.9", () => {
    expect([decided.status, superseded.status]).toEqual([409, 409]);
    const writes = read("responses-writes.yaml");
    expect(writes).toMatch(/NoteConflict:[\s\S]+\/problems\/approval-already-decided[\s\S]+\/problems\/issue-superseded/);
    expect(writes).toMatch(/NoteUpdateRefused:[\s\S]+pointer: \/add_answer/);
    expect(read("paths/note.yaml")).toMatch(/"409": \{ \$ref: \.\.\/responses-writes\.yaml#\/NoteConflict \}/);
  });

  it("names the four fact owners, their capabilities and the 404s until 5.7 and 5.9", () => {
    for (const file of ["paths/fact.yaml", "paths/fact-rows.yaml"]) {
      const text = flat(file);
      expect(text).toMatch(/`issues\.read`.+`reports\.read`.+`replies\.read`.+`questions\.ask`/);
      expect(text).toMatch(/reply \(batch 5\.7\) and of an answer \(batch 5\.9\) answer 404/);
    }
  });

  it("adds not_metered to the spend states and keeps the four before it", () => {
    expect(aiSpendStateValues).toEqual(["within", "over", "stopped", "no_budget", "not_metered"]);
  });

  it("lets a note with no approval carry no approver and no request time, and not wait for the caller", () => {
    expect([noApproval.approver_name, noApproval.requested_at, noApproval.waiting_for_you]).toEqual([null, null, false]);
    expect(flat("schemas/run-summary.yaml")).toMatch(/0 until batch 5\.5 builds approvals/);
    expect(flat("schemas/note-page.yaml")).toMatch(/oldest request first, then by the note's creation/);
  });

  it("lets a held figure match no source row", () => {
    expect(strayFigure.mismatches[0]?.source_value).toBeNull();
  });

  it("covers both the checker's fallback and a model outage with template_notes", () => {
    expect(flat("schemas/run-step-parts.yaml")).toMatch(/both when the number check failed twice and when the model did not answer/);
  });

  it("lists text in a number column on a fact row, the fifth missing code", () => {
    expect(textInColumn.missing.x).toBe("not_a_number");
    expect(read("schemas/fact-row-page.yaml")).toMatch(/enum: \[zero_division, nil, blank, not_a_number, outage\]/);
  });
});

describe("batch 5.5 contract: decisions, labels, audit and events", () => {
  it("answers a decision's withheld action 403 with one problem type each, with examples", () => {
    expect(withheld.status).toBe(403);
    const forbidden = read("responses-decisions.yaml");
    for (const type of ["figure-held", "author-cannot-approve", "assigned-elsewhere", "approval-superseded"]) {
      expect(forbidden).toContain(`type: /problems/${type}`);
    }
    expect(read("responses-decisions.yaml")).toMatch(/DecisionRefused:[\s\S]+pointer: \/reason_code[\s\S]+pointer: \/note/);
  });

  it("holds every content hash to sha256: and 64 hex digits, in the schemas and the examples", () => {
    const hashes = schemaFiles.flatMap((name) => [...read(`schemas/${name}`).matchAll(/^ +content_hash:\n(?: {6,}.*\n)+/gm)].map((match) => match[0]));
    expect(hashes.length).toBeGreaterThanOrEqual(12);
    expect(hashes.filter((text) => !text.includes("pattern: '^sha256:[0-9a-f]{64}$'"))).toEqual([]);
    const everything = ["paths/", "schemas/", "examples/"].flatMap((folder) => readdirSync(new URL(folder, openapi)).map((name) => read(`${folder}${name}`)));
    expect(everything.flatMap((text) => text.match(/sha256:[0-9a-f]+\b/g) ?? []).filter((hash) => !/^sha256:[0-9a-f]{64}$/.test(hash))).toEqual([]);
  });

  it("names audit_chain and the issue's ID for cause.labelled, both with version null", () => {
    expect([jobEvent.version, causeEvent.version]).toEqual([null, null]);
    const live = flat("schemas/live-event.yaml");
    expect(live).toMatch(/`audit_chain` \(an on-demand check/);
    expect(live).toMatch(/`cause` on `cause\.labelled`, whose resource ID is the issue's ID/);
    expect(live).toMatch(/Null too on `approval\.requested`, `approval\.decided` and `cause\.labelled`/);
  });

  it("bounds a cause code at 64 characters and gives Cause.label the newest verdict by anyone", () => {
    const request = read("schemas/cause-label-request.yaml");
    expect(request.match(/maxLength: 64/g)).toHaveLength(2);
    expect(flat("schemas/cause.yaml")).toMatch(/newest verdict on it by anyone in the workspace, with `by_you`/);
  });

  it("derives the audit entry's ID and keeps the 429 with Retry-After on the chain check", () => {
    expect(flat("schemas/audit-entry-page.yaml")).toMatch(/UUID v5 of the workspace's ID and the entry's `seq`/);
    expect(read("paths/audit-verify.yaml")).toMatch(/"429": \{ \$ref: \.\.\/responses\.yaml#\/TooManyRequests \}/);
    expect(read("responses.yaml")).toMatch(/TooManyRequests:[\s\S]+Retry-After:\n {6}description: .+\n {6}required: true/);
  });

  it("keeps one version for the whole approvers form and puts user IDs, not names, in approvers.changed", () => {
    expect(flat("schemas/approvers.yaml")).toMatch(/one version for the whole form, the rows and the rota together/);
    expect(flat("paths/approvers.yaml")).toMatch(/`approvers\.changed` with the old and new user IDs, never names/);
  });
});
// Tests the contract changes of batches 5.4 and 5.5: notes and facts, the spend meter, decisions, labels, audit and live events.
