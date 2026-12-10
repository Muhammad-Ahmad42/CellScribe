import type { Issue } from "../lib/worklist-types";
import { derivedIssue } from "./derived-issue";
import { issuePagesFixtures } from "./issue-pages.fixtures";
import { LOAD_17_NOV, nr04122 } from "./issue-nr04122";

const replace = (text: string) =>
  text
    .replace("in the same hours", "on the same day")
    .replace(
      "Shared with 22 cells on ring R-12",
      "Shared with 22 other cells in episode R-12",
    )
    .replace(
      "22 other cells on ring R-12 dropped in the same hour",
      "22 other cells in episode R-12 dropped on the same day",
    );

const nr04122Mvp: Issue = {
  ...nr04122,
  causes: nr04122.causes.map((item, index) => ({
    ...item,
    line:
      index === 1
        ? "Handover success on the cell stayed normal"
        : replace(item.line),
  })),
  evidence: nr04122.evidence
    .filter((line) => !line.text.includes("alarm"))
    .map((line) => ({ ...line, text: replace(line.text) })),
  signature: nr04122.signature && {
    ...nr04122.signature,
    conditions: nr04122.signature.conditions.map((condition) => ({
      ...condition,
      condition: condition.condition.replace(
        "in the same hour",
        "on the same day",
      ),
    })),
  },
};

const bare = {
  causes: [],
  evidence: [],
  signature: null,
  episode: null,
} satisfies Partial<Issue>;

const behind = (cell: string): Partial<Issue> => {
  const { data } = issuePagesFixtures.run17Nov;
  const found = data.find((row) => row.cell_name === cell);
  return found ? derivedIssue(found) : {};
};

const notEnoughData: Issue = {
  ...nr04122,
  ...bare,
  ...behind("NR_0107_2"),
  id: "019a8c3e-8c45-7e63-a041-50ac7d9eb004",
  cell: { id: 1072, name: "NR_0107_2", site: "0107", sector: 2, band: "n78" },
  kpi: {
    code: "call_drop_rate",
    name: "Call drop rate",
    unit: "%",
    better: "lower",
  },
  value: 1.9,
  normal: 0.6,
  band: { low: 0.4, high: 0.8 },
  gap: 1.3,
  lowest_in_days: null,
  severity: "major",
  severity_reason: "Drops above normal on a cell with little history",
  not_enough_data: {
    reason:
      "The files for NR_0107_2 cover 3 of the 14 days needed, so CellScribe does not guess.",
    load_id: LOAD_17_NOV,
  },
  note_id: "019a8c41-d188-7299-a3aa-04bb15cc0710",
};

const minor: Issue = {
  ...nr04122,
  ...bare,
  ...behind("NR_0614_3"),
  id: "019a8c3e-9d56-7f74-b152-61bd8eafc105",
  cell: { id: 6143, name: "NR_0614_3", site: "0614", sector: 3, band: "n78" },
  kpi: { code: "ho_sr", name: "Handover success", unit: "%", better: "higher" },
  value: 97.8,
  normal: 98.9,
  band: { low: 98.5, high: 99.3 },
  gap: 1.1,
  lowest_in_days: null,
  severity: "minor",
  severity_reason: "Just below normal on a quiet cell",
  episode: null,
  note_id: "019a8c41-e299-73aa-b4bb-15cc26dd0711",
};

const onItsOwn: Issue = { ...nr04122, episode: null };

const partial: Issue = {
  ...nr04122,
  partial: { files_loaded: 3, files_expected: 4, load_id: LOAD_17_NOV },
};

const stale: Issue = {
  ...nr04122,
  stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
};

const superseded: Issue = {
  ...nr04122,
  run: {
    ...nr04122.run,
    state: "superseded",
    superseded_by: "019a8c50-2d3e-7f40-8a51-b6c7d8e9f001",
  },
};

export const issuesFixtures = {
  nr04122,
  nr04122Mvp,
  notEnoughData,
  minor,
  onItsOwn,
  partial,
  stale,
  superseded,
  ...issuePagesFixtures,
};
// D4's issue fixtures (D4 §6): the reference at V1 and in the MVP, not enough data, minor, on its own, partial, stale, superseded.
