import type {
  SignatureIssue,
  SignatureIssuePage,
  SignatureIssueQuery,
} from "../lib/fault-signature-types";
import type { IssueRow } from "../lib/worklist-types";
import { faultSignaturesFixtures } from "./fault-signatures.fixtures";
import { issuePagesFixtures } from "./issue-pages.fixtures";
import { offsetOf } from "./mock-reads";

const DAY = "2026-11-17";
const rows = (): readonly IssueRow[] => issuePagesFixtures.run17Nov.data;

const asIssue = (row: IssueRow): SignatureIssue => ({
  id: row.id,
  cell_name: row.cell_name,
  kpi_name: row.kpi_name,
  severity: row.severity,
  day: DAY,
});

function rowsFor(signatureId: string): readonly IssueRow[] {
  const rules = faultSignaturesFixtures.faultSignaturesSample.data;
  const index = rules.findIndex((rule) => rule.id === signatureId);
  const rule = rules[index];
  if (!rule || !rule.fired_90d) return [];
  const transport = rows().filter(
    (row) => row.likely_cause?.family === "Transport",
  );
  if (rule.code === "x2_degradation") return transport;
  return rows().filter((_, at) => at % rules.length === index);
}

export function issuesForSignature(
  signatureId: string,
  query: SignatureIssueQuery,
): SignatureIssuePage {
  const found = rowsFor(signatureId).map(asIssue);
  const start = offsetOf(query.cursor);
  const end = start + query.limit;
  return {
    data: found.slice(start, end),
    next_cursor: end < found.length ? String(end) : null,
  };
}
// Mock only: the issues a rule raised on 17 Nov, taken from the run's own issue rows so each one opens a real D4, 10 at a time.
