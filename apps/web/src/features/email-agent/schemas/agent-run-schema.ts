import {
  agentAutonomyValues,
  agentRunStateValues,
  agentRunWaitingOnValues,
  agentToolValues,
  approvalOutcomeValues,
  approvalStateValues,
  type components,
  emailStateValues,
  emailTypeValues,
  replyKindValues,
  runKindValues,
  runStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { stateDetailSchema } from "./emails-schema";
import { replyDraftSchema } from "./reply-parts-schema";

export type AgentRun = components["schemas"]["AgentRun"];
export type AgentRunStep = components["schemas"]["AgentRunStep"];
export type AgentRunApproval = components["schemas"]["AgentRunApproval"];
export type AgentRunDraft = components["schemas"]["AgentRunDraft"];
export type AgentToolCall = components["schemas"]["AgentToolCall"];
export type AgentRunRerunAccepted =
  components["schemas"]["AgentRunRerunAccepted"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const count = () => z.int().check(z.gte(0));
const recipient = z.object({ label: text(), external: z.boolean() });
const budget = z.object({ used: count(), limit: count() });

const approvalSchema = z.object({
  id: z.uuid(),
  status: z.enum(approvalStateValues),
  decision: z.nullable(z.enum(approvalOutcomeValues)),
  requested_at: instant(),
  decided_by: z.nullable(z.object({ id: z.uuid(), name: text() })),
  decided_at: z.nullable(instant()),
  reason_label: z.nullable(text()),
  content_hash: text(),
  rule_label: text(),
  approver_label: text(),
  waiting_for_you: z.boolean(),
  allowed_actions: z.array(z.enum(["approve", "reject"])),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
});

const stepSchema = z.object({
  key: z.enum([
    "received",
    "gating",
    "released",
    "classifying",
    "extracting",
    "planning",
    "running_tools",
    "drafting",
    "checking",
    "releasing",
    "approval",
    "asking",
    "handing_over",
    "sending",
    "closed",
  ]),
  state: z.enum(["waiting", "running", "done", "failed", "not_run", "stopped"]),
  started_at: z.nullable(instant()),
  finished_at: z.nullable(instant()),
  line_params: z.record(z.string(), z.union([z.string(), z.number()])),
});

export const agentRunSchema = z.object({
  id: z.uuid(),
  email_id: z.uuid(),
  attempt: z.int().check(z.gte(1)),
  state: z.enum(agentRunStateValues),
  waiting_on: z.nullable(z.enum(agentRunWaitingOnValues)),
  status: z.enum(emailStateValues),
  state_detail: stateDetailSchema,
  autonomy: z.enum(agentAutonomyValues),
  classification: z.object({
    email_type: z.enum(emailTypeValues),
    confidence: z.nullable(z.object({ word: text(), pct: count() })),
    floor_pct: count(),
  }),
  fields: z.nullable(
    z.object({
      cells: z.nullable(z.object({ label: text(), count: count() })),
      dates: z.nullable(z.object({ label: text() })),
      kpis: z.array(text()),
      places: z.array(text()),
    }),
  ),
  tool_calls: z.array(
    z.object({
      tool: z.enum(agentToolValues),
      access: z.enum(["read", "internal_write", "external_write"]),
      input_summary: text(),
      output_summary: z.nullable(text()),
      duration_ms: z.nullable(count()),
      state: z.enum(["waiting", "running", "done", "failed"]),
    }),
  ),
  draft: z.nullable(
    z.object({
      ...replyDraftSchema.shape,
      reply_id: z.uuid(),
      kind: z.enum(replyKindValues),
      data_used: z.nullable(text()),
      not_checked: z.array(text()),
      not_enough_data: z.array(text()),
    }),
  ),
  release: z.nullable(
    z.object({ rule_label: text(), approval: z.nullable(approvalSchema) }),
  ),
  delivery: z.object({
    status: z.enum(["not_sent", "sending", "sent", "failed"]),
    sent_at: z.nullable(instant()),
    attempts: count(),
    kind: z.enum(["reply", "question", "none"]),
    to: z.array(recipient),
    cc: z.array(recipient),
  }),
  steps: z.array(stepSchema),
  analysis_run: z.nullable(
    z.object({
      id: z.uuid(),
      kind: z.enum(runKindValues),
      day: z.iso.date(),
      state: z.enum(runStateValues),
    }),
  ),
  budgets: z.object({
    tool_calls: budget,
    tokens_in: budget,
    tokens_out: budget,
  }),
  versions: z.object({ prompt: text(), tools: text(), model: text() }),
  started_at: instant(),
  finished_at: z.nullable(instant()),
  partial: z.nullable(
    z.object({
      files_loaded: count(),
      files_expected: z.int().check(z.gte(1)),
      load_id: z.uuid(),
    }),
  ),
  allowed_actions: z.array(z.literal("rerun")),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
});

export const rerunAcceptedSchema = z.object({
  run_id: z.uuid(),
  attempt: z.int().check(z.gte(2)),
  job: z.object({ id: text() }),
});
// The Zod schemas of getAgentRun's answer and of the 202 of a run again (F3 §6).
