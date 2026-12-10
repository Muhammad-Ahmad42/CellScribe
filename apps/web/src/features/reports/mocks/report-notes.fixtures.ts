import type { ReportSheetNote } from "../schemas/report-sheet-schema";
import {
  cellNameOf,
  issueIdOf,
  type KpiIssue,
  kpiIssues,
} from "./report-kpi-rows.fixtures";

export const FIGURE_FACT = "kpi_value.Q2hYv7Lk";

const factOf = (index: number) =>
  index === 0 ? FIGURE_FACT : `kpi_value.Fx${String(index).padStart(6, "0")}`;

function bodyOf(issue: KpiIssue, index: number): ReportSheetNote["body"] {
  const { sheet, value, normal } = issue;
  const unit = sheet.unit === "%" ? "%" : ` ${sheet.unit}`;
  const held = index === 5;
  return [
    { text: `${sheet.title} on ${issue.cell} fell to ` },
    {
      figure: {
        text: `${value}${unit}`,
        fact_id: factOf(index),
        check: held ? "held" : "match",
      },
    },
    { text: ", against a normal of " },
    {
      figure: {
        text: `${normal}${unit}`,
        fact_id: `kpi_normal.Fx${String(index).padStart(6, "0")}`,
        check: "match",
      },
    },
    { text: ". The drop began on 16 Nov and is still open." },
  ];
}

function noteOf(issue: KpiIssue, position: number): ReportSheetNote {
  const fallback =
    position === 3
      ? {
          sentence:
            "CellScribe couldn't write this note so every figure matches; here are the facts.",
          facts: [
            {
              label: `${issue.sheet.title} on 17 Nov`,
              value: issue.value,
              unit: issue.sheet.unit,
              fact_id: factOf(issue.index),
            },
          ],
        }
      : null;
  const total = position === 5 ? 5 : 2;
  return {
    issue_id: issueIdOf(issue.index),
    cell_name: cellNameOf(issue.index),
    kpi_name: issue.sheet.title,
    state: issue.note === "approved" ? "approved" : "pending_review",
    body: fallback ? [] : bodyOf(issue, position),
    fallback,
    number_check: { matched: position === 5 ? 4 : total, total },
    data_used: ["Daily KPI file, 17 Nov", "this cell's 8-week normal"],
    not_checked:
      position === 0
        ? [
            "Transport counters from the backhaul team; they were not in today's files",
          ]
        : [],
  };
}

export function reportNotes(): ReportSheetNote[] {
  return kpiIssues()
    .filter((issue) => issue.severity !== "minor")
    .map((issue, position) => noteOf(issue, position));
}
// G2's notes sheet (G2 §4.3): the 15 notes of the 17 Nov report, NR_0412_2's first, one with its facts and one with a figure held back.
