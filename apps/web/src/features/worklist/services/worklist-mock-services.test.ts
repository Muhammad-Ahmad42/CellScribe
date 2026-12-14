import { afterEach, describe, expect, it } from "vitest";

import { setMockControls, DEFAULT_CONTROLS } from "@/lib/mock/controls";

import { issueSchema } from "../schemas/issue-schema";
import { noteSchema } from "../schemas/note-schema";
import { cellSeriesService } from "./cell-series-service.mock";
import { issuesService } from "./issues-service.mock";
import { notesService } from "./notes-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const ISSUE = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
const NOTE = "019a8c41-7b22-7c33-8d44-9e55af66b701";

afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("worklist mock services (D4, E6)", () => {
  it("D4 shows the MVP issue without alarms, hours or the ring", async () => {
    setMockControls({ release: "mvp" });
    const issue = await issuesService.getIssue(WS, ISSUE);
    const text = JSON.stringify([
      issue.evidence,
      issue.causes,
      issue.signature,
    ]);
    expect(text).not.toMatch(/alarm|same hour|ring R-12/);
    const { data: note } = await notesService.getNote(WS, NOTE);
    expect(note.number_check).toMatchObject({ matched: 4, total: 4 });
  });

  it("E6's issue pages filter by severity and page on by cursor", async () => {
    const page = await issuesService.listIssues(WS, {
      runId: "run",
      severity: "critical",
      limit: 8,
    });
    expect(page.data.every((row) => row.severity === "critical")).toBe(true);
    expect(page.data).toHaveLength(4);
    const first = await issuesService.listIssues(WS, {
      runId: "run",
      limit: 8,
    });
    expect(first.next_cursor).toBe("8");
    const rest = await issuesService.listIssues(WS, {
      runId: "run",
      limit: 200,
      cursor: "8",
    });
    expect(rest.data[0]?.rank).toBe(9);
  });

  it("D1's five are one per episode, and E6's run keeps every issue", async () => {
    const query = { onePerEpisode: true, limit: 5 };
    const top = await issuesService.listIssues(WS, query);
    expect(top.data.map(({ rank }) => rank)).toEqual([1, 5, 6, 7, 8]);
    expect(top.counts.all).toBe(31);
    const two = await issuesService.listIssues(WS, { ...query, limit: 2 });
    expect(two.data.map(({ rank }) => rank)).toEqual([1, 5]);
    const cursor = two.next_cursor;
    const next = await issuesService.listIssues(WS, {
      ...query,
      limit: 2,
      cursor,
    });
    expect(next.data.map(({ rank }) => rank)).toEqual([6, 7]);
    const critical = await issuesService.listIssues(WS, {
      ...query,
      severity: "critical",
    });
    expect(critical.data.map(({ rank }) => rank)).toEqual([1]);
    const run = await issuesService.listIssues(WS, { runId: "run", limit: 5 });
    expect(run.data.map(({ rank }) => rank)).toEqual([1, 2, 3, 4, 5]);
  });

  it("D1 and E6 rows each open their own issue, and an unknown one is a 404", async () => {
    const query = { runId: "run", limit: 200 };
    const { data: rows } = await issuesService.listIssues(WS, query);
    expect(rows).toHaveLength(31);
    for (const row of rows) {
      const issue = await issuesService.getIssue(WS, row.id);
      expect(issue.cell.name).toBe(row.cell_name);
      expect(issue.kpi.name).toBe(row.kpi_name);
      expect(issueSchema.safeParse(issue).success).toBe(true);
      if (!issue.note_id) continue;
      const { data: note } = await notesService.getNote(WS, issue.note_id);
      expect(note.state).toBe(row.note?.state);
      expect(noteSchema.safeParse(note).success).toBe(true);
    }
    const unknown = issuesService.getIssue(WS, WS);
    await expect(unknown).rejects.toMatchObject({ status: 404 });
  });

  it("refuses an issue or a note whose links are not UUIDs", async () => {
    const issue = await issuesService.getIssue(WS, ISSUE);
    const { data: note } = await notesService.getNote(WS, NOTE);
    for (const key of ["id", "note_id", "signature_id"]) {
      const broken =
        key === "signature_id"
          ? { causes: issue.causes.map((item) => ({ ...item, [key]: "x" })) }
          : { [key]: "../x" };
      const parsed = issueSchema.safeParse({ ...issue, ...broken });
      expect(parsed.success, key).toBe(false);
    }
    const written_by = { ...note.written_by, user_id: "someone" };
    expect(noteSchema.safeParse({ ...note, written_by }).success).toBe(false);
  });

  it("D4 explains the approval a role cannot give", async () => {
    setMockControls({ rolePreset: "engineer" });
    const { data: note } = await notesService.getNote(WS, NOTE);
    expect(note.allowed_actions).toEqual(["edit", "select_actions"]);
    expect(
      note.withheld_actions.find((item) => item.action === "approve"),
    ).toMatchObject({
      code: "missing_capability",
      required_roles: ["Reviewer", "Manager"],
    });
  });

  it("D4 lists number-check mismatches", async () => {
    setMockControls({ variants: { worklist: "noteFigureHeld" } });
    const { data: note } = await notesService.getNote(WS, NOTE);
    expect(note.allowed_actions).not.toContain("approve");
    expect(note.number_check.mismatches).toEqual([
      { figure: "90.2%", source_value: "92.0%" },
    ]);
  });

  it("D4 draws the trend against the cell's normal by day and by hour", async () => {
    const query = {
      cellId: 4182,
      kpi: "pscell_change_sr",
      from: "2026-11-04",
      to: "2026-11-17",
    };
    expect(
      (await cellSeriesService.getSeries(WS, { ...query, grain: "day" }))
        .points,
    ).toHaveLength(14);
    expect(
      (await cellSeriesService.getSeries(WS, { ...query, grain: "hour" }))
        .points,
    ).toHaveLength(24);
  });
});
// Unit tests of the worklist mock services: the MVP issue, severity paging, a role's withheld approval, held figures and the series.
