import type { WorklistIssueRow } from "../lib/worklist-page-types";
import type { Issue } from "../lib/worklist-types";
import { rowById } from "./derived-issue";
import { issuesFixtures } from "./issues.fixtures";
import { heldTriage } from "./triage-memory";
import { baseTriage } from "./triage-writes";
import { worklistRowById } from "./worklist-page-mock";
import { ISSUE_NR05331 } from "./worklist-board-rows";

const { nr04122, notEnoughData } = issuesFixtures;

export function knownToIssueAnalysis(issueId: string): boolean {
  return (
    issueId === nr04122.id ||
    issueId === notEnoughData.id ||
    rowById(issueId) !== null
  );
}

function fromRow(row: WorklistIssueRow): Issue {
  const cause = row.likely_cause;
  return {
    ...nr04122,
    id: row.id,
    cell: row.cell,
    kpi: row.kpi,
    value: row.value,
    normal: row.normal,
    band: row.trend.band,
    severity: row.severity,
    episode: null,
    causes: cause
      ? [
          {
            ...nr04122.causes[0]!,
            ...cause,
            line: "",
            label: null,
            signature_id: null,
          },
        ]
      : [],
    not_enough_data:
      row.cause_state === "not_enough_data"
        ? { reason: "", load_id: notEnoughData.not_enough_data?.load_id ?? "" }
        : null,
    evidence: [],
    signature: null,
  };
}

export function withPreviewFields(issue: Issue): Issue {
  const row = worklistRowById(issue.id);
  const own = row?.kind === "issue" ? row : null;
  return {
    ...issue,
    missing_reason: own?.missing_reason ?? null,
    impact_count: own ? own.impact_count : issue.impact.failed.value,
    impact_unit: own ? own.impact_unit : "failed",
    triage: heldTriage(issue.id, baseTriage(issue.id)),
  };
}

export function previewOf(issueId: string): Issue | null {
  const row = worklistRowById(issueId);
  return row?.kind === "issue" ? withPreviewFields(fromRow(row)) : null;
}

export const missingValuePreview = () => previewOf(ISSUE_NR05331);
// Mock only: O16's issue, D4's own where D4 knows it, else built from the worklist row, with the row's impact, missing reason and triage.
