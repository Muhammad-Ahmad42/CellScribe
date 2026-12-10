import type { Issue, IssueCause, IssueRow } from "../lib/worklist-types";
import { issuePagesFixtures } from "./issue-pages.fixtures";
import { EPISODE_R12, LOAD_17_NOV, nr04122 } from "./issue-nr04122";
import { waitingRun17Nov } from "./notes-waiting.fixtures";

const ROWS = issuePagesFixtures.run17Nov.data;
const FIRST_CELL = 5000;

export const rowById = (issueId: string): IssueRow | null =>
  ROWS.find((row) => row.id === issueId) ?? null;

export const rowByCell = (cellId: number): IssueRow | null =>
  ROWS.find((row) => FIRST_CELL + row.rank === cellId) ?? null;

export function noteIdOf(row: IssueRow): string {
  const listed = waitingRun17Nov.data.find((note) => note.issue_id === row.id);
  return listed?.id ?? row.id.replace("019a8c3", "019a8c5");
}

export const rowByNote = (noteId: string): IssueRow | null =>
  ROWS.find((row) => noteIdOf(row) === noteId) ?? null;

function cellOf(row: IssueRow): Issue["cell"] {
  const [, site = "", sector = ""] = row.cell_name.split("_");
  return {
    id: FIRST_CELL + row.rank,
    name: row.cell_name,
    site,
    sector: Number(sector),
    band: "n78",
  };
}

function causesOf(row: IssueRow): IssueCause[] {
  const cause = row.likely_cause;
  if (!cause) return [];
  const line = `${row.kpi_name} moved with it on 17 Nov`;
  return [{ ...cause, line, signature_id: null, label: null }];
}

function impactOf(row: IssueRow): Issue["impact"] {
  const missing = { value: null, missing_reason: "No counters in the source" };
  const count = { value: row.impact_count, missing_reason: null };
  const users = row.impact_unit === "users";
  return {
    failed: users ? missing : count,
    attempts: missing,
    users: users ? count : missing,
    attempt_noun: row.impact_unit === "drops" ? "calls" : "attempts",
    user_note: null,
  };
}

function figuresOf(row: IssueRow): Partial<Issue> {
  const { value, normal } = row;
  const gap = value === null || normal === null ? null : value - normal;
  return {
    value,
    normal,
    band: row.trend.band,
    gap: gap === null ? null : Math.round(Math.abs(gap) * 10) / 10,
    lowest_in_days: null,
  };
}

export function derivedIssue(row: IssueRow): Issue {
  const inR12 = row.episode_name === "R-12" ? nr04122.episode : null;
  return {
    ...nr04122,
    ...figuresOf(row),
    id: row.id,
    cell: cellOf(row),
    kpi: {
      code: row.kpi_name.toLowerCase().replaceAll(" ", "_"),
      name: row.kpi_name,
      unit: row.unit,
      better: row.impact_unit === "drops" ? "lower" : "higher",
    },
    severity: row.severity,
    severity_reason: `Ranked ${row.rank} by impact on 17 Nov`,
    impact: impactOf(row),
    episode: inR12 && { ...inR12, id: EPISODE_R12 },
    causes: causesOf(row),
    not_enough_data: row.likely_cause
      ? null
      : {
          reason: `The files for ${row.cell_name} don't cover enough days, so CellScribe does not guess.`,
          load_id: LOAD_17_NOV,
        },
    evidence: [],
    signature: null,
    note_id: noteIdOf(row),
  };
}
// Mock only: the issue behind each row of D1 and E6 that no fixture draws, so a row opens its own cell, and the note it names.
