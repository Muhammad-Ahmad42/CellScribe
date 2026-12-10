import {
  type components,
  issueTriageStateValues,
  type operations,
  severityValues,
  workloadRowKindValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type TeamWorkload = components["schemas"]["TeamWorkload"];
export type WorkloadRow = components["schemas"]["WorkloadRow"];
export type WorkloadTotals = components["schemas"]["WorkloadTotals"];
export type WorkloadQueuePage = components["schemas"]["WorkloadQueuePage"];
export type QueueIssue = components["schemas"]["QueueIssue"];
export type IssueTriage = components["schemas"]["IssueTriage"];
export type PersonRef = components["schemas"]["PersonRef"];
export type WorkloadSort = NonNullable<
  operations["getTeamWorkload"]["parameters"]["query"]
>["sort"];

const text = () => z.string().check(z.minLength(1));
const person = z.looseObject({ id: text(), name: text() });
const withheld = z.looseObject({
  action: text(),
  code: text(),
  reason: z.string(),
  required_roles: z.array(z.string()),
});

const row = z.looseObject({
  kind: z.enum(workloadRowKindValues),
  person: z.nullable(person),
  open_issues: z.number(),
  notes_waiting: z.number(),
  approvals_waiting: z.number(),
  longest_wait: z.nullable(
    z.looseObject({ since: text(), kind: z.enum(["issue", "approval"]) }),
  ),
  approval_turnaround_min: z.nullable(z.number()),
});

export const teamWorkloadSchema = z.looseObject({
  rows: z.array(row),
  totals: z.looseObject({
    open_issues: z.number(),
    unassigned_issues: z.number(),
    approvals_waiting: z.number(),
    oldest_approval_since: z.nullable(text()),
    approval_turnaround_min: z.nullable(z.number()),
  }),
  window_days: z.literal(14),
  partial: z.nullable(
    z.looseObject({
      files_loaded: z.number(),
      files_expected: z.number(),
      load_id: text(),
    }),
  ),
  stale: z.nullable(
    z.looseObject({ last_file_at: text(), usual_at: z.nullable(text()) }),
  ),
  allowed_actions: z.array(z.literal("reassign")),
  withheld_actions: z.array(withheld),
  checked_at: text(),
});

const triage = z.looseObject({
  issue_id: text(),
  state: z.enum(issueTriageStateValues),
  assignee: z.nullable(person),
  version: z.number(),
  allowed_actions: z.array(z.string()),
  withheld_actions: z.array(withheld),
});

export const workloadQueueSchema = z.looseObject({
  data: z.array(
    z.looseObject({
      issue_id: text(),
      cell: z.looseObject({ id: z.number(), name: text() }),
      kpi: z.looseObject({ code: text(), name: text() }),
      severity: z.enum(severityValues),
      waiting_since: text(),
      triage,
    }),
  ),
  next_cursor: z.nullable(text()),
  total: z.number(),
  person: z.nullable(person),
});

export const assigneeListSchema = z.looseObject({
  data: z.array(person),
});

export type AssigneeList = components["schemas"]["AssigneeList"];
export type IssueTriageUpdate = components["schemas"]["IssueTriageUpdate"];
// H2's contract shapes (H2 §6): the workload read, one person's queue and the assignees, each checked with Zod at the live edge.
