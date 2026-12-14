import {
  type components,
  approvalOutcomeValues,
  approvalStateValues,
  compliancePackStateValues,
  missingCodeValues,
  packKpiStatusValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

type Schemas = components["schemas"];

export type CompliancePackRow = Schemas["CompliancePackRow"];
export type CompliancePackPage = Schemas["CompliancePackPage"];
export type CompliancePack = Schemas["CompliancePack"];
export type CompliancePackState = Schemas["CompliancePackState"];
export type PackKpi = Schemas["PackKpi"];
export type PackCell = Schemas["PackCell"];
export type PackCellPage = Schemas["PackCellPage"];
export type CoverNote = Schemas["CoverNote"];
export type PackApproval = Schemas["ReportApproval"];
export type PackDecision = {
  decision: "approved" | "rejected";
  content_hash: string;
  reason_code?: Schemas["ApprovalReasonCode"];
  note?: string;
};

const instant = z.iso.datetime({ offset: true });
const text = z.string().check(z.minLength(1));
const period = z.object({ from: z.iso.date(), to: z.iso.date() });
const clock = z.string().check(z.regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/));
const stale = z.nullable(
  z.object({ last_file_at: instant, usual_at: z.nullable(clock) }),
);
const withheld = z.array(
  z.object({
    action: z.string(),
    code: z.enum(withheldActionCodeValues),
    reason: z.string(),
    required_roles: z.array(z.string()),
  }),
);

const rowSchema = z.object({
  id: z.uuid(),
  label: text,
  period,
  state: z.enum(compliancePackStateValues),
  built_at: z.nullable(instant),
});

export const packPageSchema = z.object({
  data: z.array(rowSchema),
  next_cursor: z.nullable(text),
  default_pack_id: z.nullable(z.uuid()),
  stale,
});

const segment = z.union([
  z.object({ text: z.string() }),
  z.object({
    figure: z.object({
      text: z.string(),
      fact_id: z.string(),
      check: z.enum(["match", "held"]),
    }),
  }),
]);

export const coverNoteSchema = z.object({
  id: z.uuid(),
  body: z.array(segment),
  written_by: z.object({
    kind: z.enum(["model", "person"]),
    name: text,
    user_id: z.nullable(z.string()),
  }),
  written_at: instant,
  number_check: z.object({
    matched: z.int(),
    total: z.int(),
    mismatches: z.array(
      z.object({ figure: text, source_value: z.nullable(text) }),
    ),
  }),
  data_used: z.array(text),
  not_checked: z.array(text),
  version: z.int(),
  allowed_actions: z.array(z.literal("edit")),
  withheld_actions: withheld,
});

export const packApprovalSchema = z.object({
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

const kpiSchema = z.object({
  slot: z.int(),
  kpi: z.object({
    code: text,
    name: text,
    unit: z.string(),
    better: z.enum(["higher", "lower"]),
  }),
  threshold: z.number(),
  result: z.nullable(z.number()),
  gap: z.nullable(z.number()),
  status: z.enum(packKpiStatusValues),
  reason: z.nullable(text),
});

export const packSchema = z.object({
  ...rowSchema.shape,
  sent_at: z.nullable(instant),
  table_count: z.int(),
  recipients: z.array(
    z.object({
      kind: z.enum(["list", "person"]),
      label: text,
      count: z.nullable(z.int()),
    }),
  ),
  approver_label: z.nullable(text),
  approval: z.nullable(packApprovalSchema),
  content_hash: text,
  kpis: z.array(kpiSchema),
  cover_note: z.nullable(coverNoteSchema),
  partial: z.nullable(
    z.object({
      files_loaded: z.int(),
      files_expected: z.int(),
      load_id: z.uuid(),
    }),
  ),
  stale,
  trace_id: z.nullable(text),
  allowed_actions: z.array(z.enum(["submit", "approve", "reject"])),
  withheld_actions: withheld,
});

export const cellPageSchema = z.object({
  data: z.array(
    z.object({
      rank: z.int(),
      cell: z.object({ id: z.int(), name: text }),
      value: z.nullable(z.number()),
      missing_reason: z.nullable(
        z.object({ code: z.enum(missingCodeValues), text }),
      ),
      drag: z.number(),
    }),
  ),
  next_cursor: z.nullable(text),
  total: z.int(),
  kpi_slot: z.int(),
});
// Zod shapes of G3's reads and writes (contract Part B): the packs page, one pack with its KPIs and cover note, its cells and approval.
