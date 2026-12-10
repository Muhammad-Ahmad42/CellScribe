import {
  type components,
  approvalOutcomeValues,
  approvalStateValues,
  reportFailureStageValues,
  reportKindValues,
  reportSheetKindValues,
  reportStatusValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Report = components["schemas"]["Report"];
export type ReportPage = components["schemas"]["ReportPage"];
export type ReportRead = components["schemas"]["ReportRead"];
export type ReportKind = components["schemas"]["ReportKind"];
export type ReportFormat = "xlsx" | "pdf";
export type ReportTheme = "light" | "dark";

const count = z.int().check(z.gte(0));
const instant = z.iso.datetime({ offset: true });
const text = z.string().check(z.minLength(1));
const day = z.iso.date();
const clock = z.string().check(z.regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/));
const LOGO_PATH =
  /^\/v1\/workspaces\/[^/]+\/branding\/logo(\?version=[0-9]+)?$/;

const scopeSchema = z.union([
  z.object({ kind: z.literal("all") }),
  z.object({
    kind: z.literal("groups"),
    groups: z
      .array(z.object({ id: z.uuid(), name: text }))
      .check(z.minLength(1)),
  }),
  z.object({
    kind: z.literal("list"),
    cell_count: z.int().check(z.gte(1)),
  }),
]);

const partialSchema = z.union([
  z.object({
    files_loaded: count,
    files_expected: z.int().check(z.gte(1)),
    load_id: z.uuid(),
  }),
  z.object({
    days_partial: z.int().check(z.gte(1)),
    days: z.int().check(z.gte(2)),
  }),
]);

const approvalSchema = z.object({
  id: z.uuid(),
  status: z.enum(approvalStateValues),
  decision: z.nullable(z.enum(approvalOutcomeValues)),
  requested_at: instant,
  waiting_for_you: z.boolean(),
  decided_by: z.nullable(z.object({ id: z.uuid(), name: text })),
  decided_at: z.nullable(instant),
  reason_label: z.nullable(text),
  allowed_actions: z.array(z.enum(["approve", "reject"])),
});

export const reportSchema = z.object({
  id: z.uuid(),
  title: text,
  kind: z.enum(reportKindValues),
  period: z.object({ from: day, to: day }),
  scope: scopeSchema,
  created_at: instant,
  built_at: z.nullable(instant),
  status: z.enum(reportStatusValues),
  sent_at: z.nullable(instant),
  failed_at: z.nullable(instant),
  failure: z.nullable(
    z.object({
      stage: z.enum(reportFailureStageValues),
      at: instant,
      reason: text,
    }),
  ),
  recipient_list: z.nullable(z.object({ name: text })),
  approver_label: z.nullable(text),
  waiting_since: z.nullable(instant),
  approval: z.nullable(approvalSchema),
  health_score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
  health_reason: z.nullable(z.enum(["not_scored_yet", "not_built"])),
  partial: z.nullable(partialSchema),
  data_changed_after_sending: z.boolean(),
  next_due_at: z.nullable(instant),
  counts: z.object({
    issues: count,
    critical: count,
    major: count,
    minor: count,
    approved_notes: count,
    pending_notes: count,
    episodes: count,
    episode_cells: count,
  }),
});

export const reportReadSchema = z.extend(reportSchema, {
  checked_at: instant,
  run_id: z.nullable(z.uuid()),
  load_id: z.nullable(z.uuid()),
  cells: z.nullable(z.object({ reported: count, expected: count })),
  branding: z.object({
    display_name: text,
    logo_url: z.nullable(z.string().check(z.regex(LOGO_PATH))),
  }),
  sheets: z.array(
    z.object({
      id: z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)),
      kind: z.enum(reportSheetKindValues),
      title: text,
      row_count: count,
    }),
  ),
});

export const reportPageSchema = z.object({
  checked_at: instant,
  data: z.array(reportSchema),
  stale: z.nullable(
    z.object({ last_file_at: instant, usual_at: z.nullable(clock) }),
  ),
  next_cursor: z.nullable(text),
});
// Zod schemas of getReport and listReports (D1, E6, G1 §6): a report with kind, period, scope, state, health, counts; a page with stale.
