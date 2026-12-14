import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  fileFailureCodeValues,
  missingCodeValues,
  rejectedRowReasonCodeValues,
  topologyRejectedRowReasonCodeValues,
  type components,
  type operations,
} from "../generated/schema.ts";

type Schemas = components["schemas"];
type Accepts<T, V> = [V] extends [T] ? true : false;

const openapi = new URL("../openapi/", import.meta.url);
const read = (name: string) => readFileSync(new URL(name, openapi), "utf8");
const flat = (name: string) => read(name).replace(/\s+/g, " ");

function block(text: string, name: string): string {
  return text.split(/\n(?=\S)/).find((part) => part.startsWith(`${name}:`)) ?? "";
}

function answers(text: string): string[] {
  return [...text.matchAll(/^ {4}("?\w+"?):/gm)].map((match) => (match[1] ?? "").replaceAll('"', ""));
}

const everything = ["", "paths/", "schemas/", "examples/"].flatMap((folder) =>
  readdirSync(new URL(folder, openapi))
    .filter((name) => name.endsWith(".yaml"))
    .map((name) => ({ name: `${folder}${name}`, text: read(`${folder}${name}`) })),
);

const textInNumberColumn = { code: "not_a_number", text: "The source sent text in a number column" } satisfies Schemas["MissingReason"];
const noCells = { expected: null, reported: 944 } satisfies Schemas["Load"]["cells"];
const dayWithNoList = { day: "2026-11-17", file_count: 4, cells_reported: 944, cells_expected: null, health_score: 92, run: null } satisfies Schemas["LoadDay"];
const unknownBand = { row: 41, column: "Band", reason: { code: "unknown_band", text: "The band isn't recognised" } } satisfies Schemas["TopologyRejectedRow"];
const archiveFailure = { code: "archive_limits", text: "An archive is nested too deep.", rows_rejected: null, trace_id: null } satisfies Schemas["FileFailure"];
const partlyMapped = { file_id: "019a8c38-4e65-7f76-8087-c1d2e3f4a5b6", name: "KPI_NR_17Nov.xlsx", received_at: "2026-11-18T03:12:00Z", state: "partial" } satisfies NonNullable<Schemas["ColumnMap"]["last_file"]>;
const notReloadable: operations["loadFileAgain"]["responses"][409]["content"]["application/problem+json"] = {
  type: "/problems/file-not-reloadable",
  title: "Can't load this file again",
  status: 409,
};
const mapRefused: operations["saveColumnMap"]["responses"][422]["content"]["application/problem+json"] = {
  type: "/problems/validation",
  title: "The request is not valid",
  status: 422,
  errors: [{ pointer: "/columns/7/target", detail: "Cell name is already mapped to Cell Name" }],
};
const kpiRefused: operations["updateKpiSetting"]["responses"][422]["content"]["application/problem+json"] = {
  type: "/problems/validation",
  title: "The request is not valid",
  status: 422,
  errors: [{ pointer: "/alarm_at", detail: "The alarm level must be at or below the target, since higher is better" }],
};
const bandIsNotAFileReject: Accepts<Schemas["RejectedRow"]["reason"]["code"], "unknown_band"> = false;
const loadStateStays: Accepts<Schemas["Load"]["state"], "partial"> = false;

describe("the values batch 5.2 stores (04 §7, rule 3)", () => {
  it("adds not_a_number for text in a number column, in step with its description", () => {
    expect(missingCodeValues).toHaveLength(11);
    expect(missingCodeValues.slice(6, 10)).toEqual(["zero_division", "nil", "blank", "not_a_number"]);
    expect(textInNumberColumn.code).toBe("not_a_number");
    const lines = (read("schemas/missing-reason.yaml").split("  x-enum-descriptions:\n")[1] ?? "").split("\n  examples:")[0] ?? "";
    expect(lines.split("\n").filter((line) => line.startsWith("    - "))).toHaveLength(missingCodeValues.length);
  });

  it("makes the cell expected on a load nullable, as the loaded day's already is", () => {
    expect(noCells.expected).toBeNull();
    expect(dayWithNoList.cells_expected).toBeNull();
    expect(flat("schemas/load.yaml")).toMatch(/expected: type: \[integer, "null"\] minimum: 0 description: Cells expected, in cells; null while the workspace has no cell list/);
  });
});

describe("the reject codes (E4 §6; J7 §6)", () => {
  it("keeps E4's four file codes and puts unknown_band on the site list only", () => {
    expect([...rejectedRowReasonCodeValues].sort()).toEqual(["bad_date", "outside_period", "repeated_row", "unknown_cell"]);
    expect(topologyRejectedRowReasonCodeValues).toEqual(["missing_site", "missing_coordinates", "bad_coordinates", "repeated_cell", "bad_azimuth", "missing_cell_name", "unknown_band"]);
    expect(unknownBand.reason.code).toBe("unknown_band");
    expect(bandIsNotAFileReject).toBe(false);
  });

  it("gives unknown_cell its new meaning and outside_period its new one, with no old text left", () => {
    const rejects = flat("schemas/reject-page.yaml");
    expect(rejects).toMatch(/`unknown_cell`: the row has no cell name, or the cell is new and the column map has no vendor pack/);
    expect(rejects).toMatch(/`outside_period`: the date is after today in the workspace's zone, or before the oldest day kept/);
    expect(rejects).toContain('`outside_period` "The date is in the future or too old to keep"');
    const old = everything.filter(({ text }) => text.includes("isn't in this workspace's cell list") || text.includes("outside the file's period"));
    expect(old.map(({ name }) => name)).toEqual([]);
  });

  it("maps the band to its technology and names the provisional code", () => {
    const rejects = flat("schemas/topology-reject-page.yaml");
    expect(rejects).toMatch(/`unknown_band`, batch 5\.2, provisional until B38/);
    expect(rejects).toMatch(/A band starting with `n` is NR; `L`, `B` or `E` is LTE; `U` or `W` is UMTS; `G`, `DCS` or `PCS` is GSM/);
  });

  it("counts every rejected row and lists the first 10,000, on the three reject pages", () => {
    for (const name of ["schemas/reject-page.yaml", "schemas/test-reject-page.yaml", "schemas/topology-reject-page.yaml"]) {
      expect(flat(name)).toMatch(/All are counted; the first 10,000 are kept and listed/);
    }
  });
});

describe("loads (E4, D1, J8)", () => {
  it("opens any load of a day, and names the day's newest current load in the list", () => {
    expect(flat("paths/load.yaml")).toMatch(/Any load of a day is accepted, current, superseded or failed/);
    expect(flat("paths/loads.yaml")).toMatch(/Each item's `id` is the day's newest current load/);
    expect(flat("schemas/load-summary.yaml")).toMatch(/The day's newest current load, the `loadId` that E4 opens/);
    expect(flat("schemas/load.yaml")).toMatch(/It may be any load of the day/);
  });

  it("answers 409 to loading a file again unless its last load failed and none runs, with its own problem", () => {
    const post = block(read("paths/file-loads.yaml"), "post");
    expect(answers(post.split("  responses:\n")[1] ?? "")).toEqual(["202", "401", "403", "404", "409", "422", "429", "5XX"]);
    expect(post).toContain('"409": { $ref: ../responses-files.yaml#/FileNotReloadable }');
    expect(flat("paths/file-loads.yaml")).toMatch(/Only a file whose last load failed, with no load of it running, is read again; any other answers 409/);
    const refused = block(read("responses-files.yaml"), "FileNotReloadable");
    expect(refused).toMatch(/type: \/problems\/file-not-reloadable\n +title: Can't load this file again\n +status: 409/);
    expect(refused).toMatch(/summary: The last load did not fail/);
    expect(refused).toMatch(/summary: A load of the file is still running/);
    expect(notReloadable.status).toBe(409);
  });

  it("adds type_not_allowed and archive_limits to a file's failure codes (ADR 0033, question 2)", () => {
    expect(fileFailureCodeValues).toEqual(["format_not_recognised", "rows_rejected", "attempts_exhausted", "malware_found", "type_not_allowed", "archive_limits"]);
    expect(archiveFailure.code).toBe("archive_limits");
  });

  it("means loaded with some columns not mapped by partial, on both last_file states", () => {
    expect(partlyMapped.state).toBe("partial");
    expect(loadStateStays).toBe(false);
    expect(flat("schemas/column-map.yaml")).toMatch(/`partial`, loaded with some columns not mapped \(the load's `columns_unmapped` is above 0\)/);
    expect(flat("schemas/source.yaml")).toMatch(/`partial` is loaded with some columns not mapped \(the load's `columns_unmapped` is above 0\); rows rejected fail the whole load/);
  });
});

describe("the column map and the KPI settings (J8, J6)", () => {
  it("answers a broken map with 422 and a pointer per row, and keeps the reused-key answer", () => {
    expect(mapRefused.errors?.[0]?.pointer).toBe("/columns/7/target");
    expect(read("paths/column-map.yaml")).toContain('"422": { $ref: ../responses-settings.yaml#/ColumnMapRefused }');
    const refused = block(read("responses-settings.yaml"), "ColumnMapRefused");
    expect(refused).toMatch(/- pointer: \/columns\/7\/target\n +detail: Cell name is already mapped to Cell Name/);
    expect(refused).toMatch(/- pointer: \/columns\n +detail: Map one column to the cell name and one to the date/);
    expect(refused).toContain("idempotency-key-reused.yaml#/IdempotencyKeyReused");
  });

  it("answers a broken KPI setting with 422 and a pointer on the field, and keeps the reused-key answer", () => {
    expect(kpiRefused.errors?.[0]?.pointer).toBe("/alarm_at");
    expect(read("paths/kpi.yaml")).toContain('"422": { $ref: ../responses-settings.yaml#/KpiSettingRefused }');
    const refused = block(read("responses-settings.yaml"), "KpiSettingRefused");
    expect(refused).toMatch(/- pointer: \/alarm_at\n +detail: The alarm level must be at or below the target, since higher is better/);
    expect(refused).toMatch(/- pointer: \/target\n +detail: Use a value from 0 to 100/);
    expect(refused).toContain("idempotency-key-reused.yaml#/IdempotencyKeyReused");
  });

  it("gives a KPI both counters only when every current map that carries it does", () => {
    expect(flat("schemas/kpi-setting-page.yaml")).toMatch(/Whether every current column map that carries this KPI gives it both its numerator and its denominator, for the formula text; false when no current map carries it/);
  });
});

describe("the source test and the site list (J7, J8)", () => {
  it("writes nothing to kpi or net, keeps each result 30 days and leaves the source's version alone", () => {
    const test = flat("paths/source-test.yaml");
    expect(test).toMatch(/writes nothing to `kpi` or `net`/);
    expect(test).toMatch(/kept as a test of its own for 30 days, a draft's too/);
    expect(test).toMatch(/also kept on the source as `last_test`, without changing its version/);
    expect(flat("paths/source-test-result.yaml")).toMatch(/A test is kept 30 days, a draft's too, then answers 404/);
    expect(flat("schemas/source.yaml")).toMatch(/A test of the saved map sets it without changing `version`, so the source's ETag stays/);
    expect(read("paths/source-test.yaml")).toContain('"409": { $ref: ../responses-settings.yaml#/TestRunning }');
  });

  it("takes the site list up to 50,000,000 bytes, with 413 and 415, and states the Groups format", () => {
    const post = block(read("paths/topology-imports.yaml"), "post");
    expect(answers(post.split("  responses:\n")[1] ?? "")).toEqual(["202", "401", "403", "404", "413", "415", "422", "429", "5XX"]);
    expect(flat("paths/topology-imports.yaml")).toMatch(/up to 50,000,000 bytes \(413 above, 415 for another type\)/);
    const upload = flat("schemas/topology-import-page.yaml");
    expect(upload).toMatch(/at most 50,000,000 bytes \(50 MB in decimal MB, P236\)/);
    expect(upload).toMatch(/Groups are separated by `;`, each with an optional `kind:` prefix of `region`, `cluster`, `vendor` or `custom`, `custom` when none/);
    expect(upload).toMatch(/A row's groups add memberships and never remove one/);
    expect(read("responses-files.yaml")).toMatch(/max_bytes: 50000000/);
  });
});

describe("job progress (07 §8; B124)", () => {
  it("adds no resource type: a test and an import report on job", () => {
    expect(flat("schemas/live-event.yaml")).toMatch(/A source test and a site list import never map: their `job\.progress` stays on `job`, the ID of the 202's job/);
    expect(flat("schemas/live-event-type.yaml")).toMatch(/A source test \(J7, J8\) and a site list import \(J7\) have no resolver and no resource type of their own: they stay on the job/);
    expect(flat("paths/source-test.yaml")).toMatch(/`job\.progress` for resource `job`, the 202's job ID/);
    expect(flat("paths/topology-imports.yaml")).toMatch(/`job\.progress` for resource `job`, the 202's job ID/);
    const named = everything.filter(({ text }) => /\b(?:source_test|topology_import)\b/.test(text));
    expect(named.map(({ name }) => name)).toEqual([]);
  });
});
// Tests the batch 5.2 contract: values, reject codes, loads, the column map, KPI settings, the source test, the site list and job progress.
