import type {
  QueueIssue,
  WorkloadQueuePage,
} from "../schemas/team-workload-schema";
import { mayTriage, withheldFor } from "./team-workload-access";
import { PEOPLE, type SeedIssue } from "./team-workload-issues.fixtures";
import { hoursBefore } from "./team-workload.fixtures";
import { heldBy, versionOf } from "./team-workload-memory";

const PAGE = 10;

function triageOf(issue: SeedIssue, owner: string): QueueIssue["triage"] {
  const person = PEOPLE.find((one) => one.id === owner) ?? null;
  const allowed = mayTriage();
  return {
    issue_id: issue.id,
    state: person ? "assigned" : "new",
    assignee: person,
    dismiss_reason: null,
    version: versionOf(issue.id),
    allowed_actions: allowed ? ["assign", "watch"] : [],
    withheld_actions: allowed ? [] : [withheldFor("assign")],
  };
}

export function queueOf(owner: string): WorkloadQueuePage {
  const held = heldBy(owner);
  return {
    data: held.slice(0, PAGE).map((issue) => ({
      issue_id: issue.id,
      cell: issue.cell,
      kpi: { ...issue.kpi, unit: "%", better: "higher" },
      severity: issue.severity,
      waiting_since: hoursBefore(issue.hoursAgo),
      triage: triageOf(issue, owner),
    })),
    next_cursor: null,
    total: held.length,
    person: PEOPLE.find((one) => one.id === owner) ?? null,
  };
}
// Mock only: one person's open issues, longest waiting first, ten to a page, each with the triage a reassign sends its version from.
