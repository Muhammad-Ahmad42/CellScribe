import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  faultFamilyValues,
  fieldErrorCodeValues,
  withheldActionCodeValues,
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

const NOW = "2026-11-18T05:40:00Z";
const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";

const noSite = { id: 4190, name: "NR_0501_1", site: null, sector: 1, band: "n78" } satisfies Schemas["IssueCell"];
const twoRuns = {
  runs: [
    { id: "019a8d10-3c4b-7a5e-9f60-1b2c3d4e5f60", day: "2026-11-17", job: { id: "1843" } },
    { id: "019a8d10-4d5c-7b6f-8a71-2c3d4e5f6071", day: "2026-11-18", job: { id: "1844" } },
  ],
  job: { id: "1843" },
} satisfies Schemas["RunsStarted"];
const jobless: Accepts<Schemas["RunsStarted"]["runs"][number], { id: string; day: string }> = false;
const ok = { status: "ok", checked_at: NOW, trace_id: null } satisfies Schemas["HealthPartMeta"];
const gone = { status: "unavailable", checked_at: NOW, trace_id: TRACE } satisfies Schemas["HealthPartMeta"];
const summary = {
  issues: { all: 31, critical: 4, major: 11, minor: 16 },
  episodes: { count: 2, cells: 32 },
  notes: { ...ok, value: { waiting: 6, for_you: 1, for_others: 5, approved: 9 } },
  figures: { ...gone, value: null },
} satisfies Schemas["RunSummary"];
const noRunYet = {
  data: [],
  next_cursor: null,
  day: null,
  run_id: null,
  cell_count: 0,
  counts: { all: 0, critical: 0, major: 0, minor: 0 },
  group: null,
  checked_at: NOW,
  note_part: ok,
} satisfies Schemas["IssuePage"];
const noNote: Schemas["IssueRow"]["note"] = null;
const noCoverage: Schemas["Issue"]["coverage"] = null;
const withheld = { action: "accept", code: "superseded", reason: "A newer analysis replaced this one.", required_roles: [] } satisfies Schemas["WithheldAction"];
const seriesRefused: operations["getCellSeries"]["responses"][422]["content"]["application/problem+json"] = {
  type: "/problems/validation",
  title: "The request is not valid",
  status: 422,
  errors: [{ pointer: "/grain", detail: "Hourly values are not available yet.", code: "grain_not_available" }],
};
const issuesFound = { type: "issue.created", resource_type: "run", resource_id: RUN, version: "14" } satisfies Schemas["LiveEvent"];

describe("what the issue and the run carry (batch 5.3, items 1, 13, 14)", () => {
  it("lets a cell have no site, as net.cell.site_id may", () => {
    expect(noSite.site).toBeNull();
    const cell: Accepts<Schemas["IssueCell"]["site"], null> = true;
    expect(cell).toBe(true);
    expect(flat("schemas/issue-cell.yaml")).toMatch(/null when the cell has no site, as `net\.cell\.site_id` may be/);
  });

  it("lets coverage be null on daily data, which keeps no hour count", () => {
    expect(noCoverage).toBeNull();
    expect(flat("schemas/issue.yaml")).toMatch(/null on daily data, which keeps no hour count \(DM2\)/);
  });

  it("makes the notes and figures of a summary composed parts, each with its status and checked_at", () => {
    expect(summary.notes.status).toBe("ok");
    expect(summary.figures.value).toBeNull();
    const text = flat("schemas/run-summary.yaml");
    expect(text).toMatch(/notes: description: [^:]*allOf: - \$ref: \.\/service-health\.yaml#\/HealthPartMeta/);
    expect(text).toMatch(/figures: description: [^:]*allOf: - \$ref: \.\/service-health\.yaml#\/HealthPartMeta/);
    expect(text).toMatch(/A part that is not available is never sent as zeros/);
    expect(read("examples/run-17nov.yaml")).toMatch(/notes:\n +status: ok\n +checked_at: "2026-11-18T05:40:00Z"\n +trace_id: null\n +value: \{ waiting: 6/);
  });

  it("lets a row's note be null, with the page's note_part saying why", () => {
    expect(noNote).toBeNull();
    expect(gone.status).toBe("unavailable");
    const row = block(read("schemas/issue-row.yaml"), "IssueRow");
    expect(flat("schemas/issue-row.yaml")).toMatch(/null when the page's `note_part` is `unavailable`/);
    expect(row).toMatch(/note:\n +description:[\s\S]+oneOf:[\s\S]+- type: "null"/);
    expect(read("schemas/issue-page.yaml")).toMatch(/^ {4}- note_part$/m);
    expect(read("paths/issues.yaml")).toMatch(/note: null/);
  });

  it("offers accept and reject on a cause before the labelling route exists, and withholds with superseded", () => {
    const actions = flat("schemas/cause.yaml");
    expect(actions).toMatch(/`accept` and `reject` for a caller who holds it on a current run, offered from batch 5\.3 although the labelling route \(`labelIssueCause`\) waits for batch 5\.5/);
    expect(actions).toMatch(/`missing_capability` with `required_roles`, or `superseded` when a newer run replaced the issue's run/);
    expect(withheldActionCodeValues).toContain("superseded");
    expect(withheld.code).toBe("superseded");
    expect(read("schemas/cause.yaml")).toMatch(/enum: \[accept, reject\]/);
  });
});

describe("the issue list in the day view (items 6, 16)", () => {
  it("answers 200 with nothing before any run, and day and run_id null", () => {
    expect(noRunYet.day).toBeNull();
    expect(noRunYet.run_id).toBeNull();
    const page = flat("schemas/issue-page.yaml");
    expect(page).toMatch(/day: type: \[string, "null"\] format: date/);
    expect(page).toMatch(/run_id: type: \[string, "null"\] format: uuid/);
    expect(flat("paths/issues.yaml")).toMatch(/Before any run exists the answer is 200 with empty `data`, and `day` and `run_id` null/);
    expect(read("paths/issues.yaml")).toMatch(/noRunYet:/);
  });

  it("names the lead run and counts the issues the page lists", () => {
    const page = flat("schemas/issue-page.yaml");
    expect(page).toMatch(/In the day view it is the day's lead run: its current whole-day run, else its latest finished scoped run/);
    expect(page).toMatch(/The issues the page lists \(the day view's, or the run's\), or the group's when one is set, by severity, whatever the severity filter/);
    expect(flat("paths/issues.yaml")).toMatch(/the latest finished one that covered a cell and KPI wins, ranked by impact; the page's `run_id` is the lead run and its `counts` follow the listed issues/);
  });
});

describe("starting, reading and stopping a run (items 4, 5)", () => {
  it("gives each started run its own job, and the first run's job beside them", () => {
    expect(twoRuns.runs.map((run) => run.job.id)).toEqual(["1843", "1844"]);
    expect(twoRuns.job).toEqual(twoRuns.runs[0]?.job);
    expect(jobless).toBe(false);
    expect(read("schemas/runs-started.yaml")).toMatch(/required: \[id, day, job\]/);
    expect(flat("schemas/runs-started.yaml")).toMatch(/The first run's job, the same as `runs\[0\]\.job`/);
  });

  it("makes the run's version the ETag of the read and the version a live event carries", () => {
    expect(issuesFound.version).toBe("14");
    for (const name of ["paths/run.yaml", "paths/run-cancel.yaml", "paths/run-retry.yaml"]) {
      expect(read(name)).toMatch(/ETag:/);
    }
    expect(flat("schemas/run.yaml")).toMatch(/The run's version is the ETag of the read, and the `version` that a `job\.progress` event naming the run carries/);
    expect(flat("schemas/live-event.yaml")).toMatch(/On `job\.progress` naming a run it is the run's version, the ETag of GET \/runs\/\{runId\}/);
  });

  it("reads a run whose job died as failed with attempts_exhausted, and a cancelled run as having no summary", () => {
    expect(flat("schemas/run.yaml")).toMatch(/A run whose job died on its last attempt reads as `failed` with the code `attempts_exhausted`, never as `running`/);
    expect(flat("schemas/run.yaml")).toMatch(/null until the run is done, and for a cancelled run, whose results are deleted/);
    expect(flat("paths/run-cancel.yaml")).toMatch(/answers 409 `run-not-cancellable`/);
    expect(flat("paths/run-retry.yaml")).toMatch(/failed on an unreadable file, answers 409 `run-not-retryable`/);
    const conflict = read("responses-analyses.yaml");
    expect(conflict).toMatch(/type: \/problems\/run-not-cancellable/);
    expect(conflict).toMatch(/type: \/problems\/run-not-retryable/);
  });

  it("refuses a start with a pointer and a code for each check", () => {
    const refused = block(read("responses-analyses.yaml"), "RunRequestRefused");
    expect(refused).toMatch(/- pointer: \/cells\/names\n +detail: [^\n]+\n +code: unknown_cells/);
    expect(refused).toMatch(/- pointer: \/first_day\n +detail: [^\n]+\n +code: no_load_for_day/);
    expect(refused).toMatch(/- pointer: \/last_day\n +detail: Choose 31 days or fewer\.\n +code: range_too_long/);
    expect(refused).toMatch(/- pointer: \/excluded_cell_ids\n/);
    const request = read("schemas/run-request.yaml");
    expect(request).toMatch(/excluded_cell_ids:\n +type: array\n +maxItems: 5000\n +uniqueItems: true/);
    expect(request).toMatch(/type: integer\n +minimum: 1/);
    expect(read("schemas/run-cells.yaml")).toMatch(/maxItems: 5000/);
    expect(read("schemas/runs-started.yaml")).toMatch(/maxItems: 31/);
  });
});

describe("episodes, causes and the day's signature counts (items 7, 8, 11, 12)", () => {
  it("orders episodes by severity, cells, start and ID, with a keyset cursor", () => {
    expect(flat("paths/episodes.yaml")).toMatch(/Ordered by severity \(critical first\), then cells \(most first\), then start \(earliest first\), then ID \(proposed, batch 5\.3\)/);
    expect(flat("paths/episodes.yaml")).toMatch(/The cursor is an opaque keyset position over that order/);
    expect(flat("schemas/episode-page.yaml")).toMatch(/by severity, then cells \(most first\), then start, then ID/);
  });

  it("counts D7 and its issue list over current runs only", () => {
    expect(flat("paths/fault-signatures.yaml")).toMatch(/The counts cover current runs only, those that are done and not superseded, with a cell counted once a day/);
    expect(flat("paths/fault-signature-issues.yaml")).toMatch(/The issues are those of current runs only, done and not superseded, newest day first, then by rank/);
    expect(flat("schemas/signature-issue-page.yaml")).toMatch(/over current runs only \(done, not superseded\)/);
    expect(flat("schemas/fault-signature-page.yaml")).toMatch(/not from the age of `as_of`, which is old each morning before the day's file arrives/);
  });

  it("keeps the eight families, with no radio family in the cause list's example", () => {
    expect(faultFamilyValues).toHaveLength(8);
    expect(faultFamilyValues).not.toContain("radio");
    const example = read("paths/causes.yaml").split("exportCauses:")[1] ?? "";
    const families = [...example.matchAll(/^ {18}- code: (\w+)$/gm)].map((match) => match[1] ?? "");
    expect(families).toEqual(["transport", "mobility", "interference"]);
    expect(families.filter((code) => !(faultFamilyValues as readonly string[]).includes(code))).toEqual([]);
    expect(flat("schemas/cause-family-page.yaml")).toMatch(/one of the eight families of FaultFamily/);
  });

  it("sends episode days as dates in the MVP, and keeps the instant form for V1", () => {
    expect(flat("schemas/episode.yaml")).toMatch(/In the MVP it is always a day; once hourly facts exist \(V1\) it may be an RFC 3339 instant in UTC/);
    const mvp = block(read("examples/episodes-17nov.yaml"), "Episodes17NovMvp");
    const days = [...mvp.matchAll(/^ {8}(?:start|end): "([^"]+)"$/gm)].map((match) => match[1] ?? "");
    expect(days.length).toBeGreaterThan(0);
    expect(days.filter((day) => !/^\d{4}-\d{2}-\d{2}$/.test(day))).toEqual([]);
    expect(read("paths/episodes.yaml")).toMatch(/day17NovMvp:/);
  });
});

describe("the cell series' refusals (item 9)", () => {
  it("answers 422 for from after to, a range over 366 days, an unknown KPI and the hour grain in the MVP", () => {
    expect(seriesRefused.errors?.[0]?.code).toBe("grain_not_available");
    expect(fieldErrorCodeValues).toEqual(expect.arrayContaining(["from_after_to", "range_too_long", "unknown_kpi", "grain_not_available"]));
    expect(read("paths/cell-series.yaml")).toContain('"422": { $ref: ../responses-analyses.yaml#/CellSeriesRefused }');
    const refused = block(read("responses-analyses.yaml"), "CellSeriesRefused");
    expect(refused).toMatch(/- pointer: \/from\n +detail: [^\n]+\n +code: from_after_to/);
    expect(refused).toMatch(/- pointer: \/to\n +detail: Choose 366 days or fewer\.\n +code: range_too_long/);
    expect(refused).toMatch(/- pointer: \/kpi\n +detail: [^\n]+\n +code: unknown_kpi/);
    expect(refused).toMatch(/- pointer: \/grain\n +detail: [^\n]+\n +code: grain_not_available/);
    expect(flat("paths/cell-series.yaml")).toMatch(/A series covers at most 366 days \(proposed, batch 5\.3\)\. In the MVP the grain is the day; `grain=hour` answers 422/);
  });
});

describe("evidence, fact IDs and the live event (items 2, 3, 10)", () => {
  it("keeps evidence lines with a row of at least 1, and the fact ID pattern the same in both places", () => {
    expect(flat("schemas/evidence.yaml")).toMatch(/first_row: type: integer minimum: 1/);
    const pattern = "pattern: '^[a-z_]+\\.[A-Za-z0-9_-]+$'";
    expect(read("schemas/fact.yaml")).toContain(pattern);
    expect(read("schemas/evidence.yaml")).toContain(pattern);
  });

  it("names the run on issue.created, which goes once per run", () => {
    expect(issuesFound.resource_type).toBe("run");
    expect(flat("schemas/live-event.yaml")).toMatch(/`run` on `issue\.created`, sent once per run that found issues and naming that run, not once per issue/);
    expect(flat("schemas/live-event-type.yaml")).toMatch(/sent once per run, not once per issue; its resource is the run/);
    expect(read("paths/events.yaml")).toMatch(/type: issue\.created\n +resource_type: run\n/);
  });
});
// Tests the batch 5.3 contract: the run, issue, episode and series reads, composed parts, the day view, refusals and the live event.
