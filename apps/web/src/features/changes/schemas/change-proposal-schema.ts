import {
  changeProposalDecisionValues,
  changeProposalStatusValues,
  type components,
  guardrailStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ChangeProposal = components["schemas"]["ChangeProposal"];
export type ProposalDecisionBody = components["schemas"]["ApprovalDecision"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });

const cellSchema = z.object({
  id: z.int(),
  name: text(),
  site_name: text(),
});

const windowSchema = z.object({
  start_hour: z.int(),
  end_hour: z.int(),
  weekdays: z.array(z.int()),
});

const parameterSchema = z.object({
  parameter: text(),
  unit: z.nullable(text()),
  current: text(),
  proposed: text(),
  rollback_value: text(),
});

const guardrailSchema = z.object({
  kpi_name: text(),
  limit: text(),
  now: z.nullable(z.number()),
  unit: text(),
  state: z.enum(guardrailStateValues),
});

const approvalSchema = z.object({
  id: z.uuid(),
  required_roles: z.array(text()),
  why: text(),
  requested_at: instant(),
  expires_at: z.nullable(instant()),
  decision: z.nullable(z.enum(changeProposalDecisionValues)),
  decided_by: z.nullable(z.object({ id: z.uuid(), name: text() })),
  decided_at: z.nullable(instant()),
  reason_label: z.nullable(text()),
  content_hash: text(),
});

const partialSchema = z.object({
  files_loaded: z.int(),
  files_expected: z.int(),
  load_id: z.uuid(),
  missing: z.optional(z.array(text())),
});

export const changeProposalSchema = z.object({
  id: z.uuid(),
  summary: text(),
  cells: z.array(cellSchema),
  window: z.nullable(windowSchema),
  parameters: z.array(parameterSchema),
  guardrails: z.array(guardrailSchema),
  written_by: text(),
  created_at: instant(),
  status: z.enum(changeProposalStatusValues),
  approval: approvalSchema,
  allowed_actions: z.array(z.enum(["approve", "reject"])),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
  version: z.int(),
  partial: z.nullable(partialSchema),
});
// The Zod shape of GET /change-proposals/{proposalId} (D14 §6) with the contract types the screen and its decision use.
