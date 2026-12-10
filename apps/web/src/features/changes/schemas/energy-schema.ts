import {
  type components,
  energyCandidateKindValues,
  guardrailStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type EnergySavingPage = components["schemas"]["EnergySavingPage"];
export type EnergyCandidate = components["schemas"]["EnergyCandidate"];
export type EnergyWindow = components["schemas"]["EnergyWindow"];
export type Guardrail = components["schemas"]["Guardrail"];
export type GuardrailState = components["schemas"]["GuardrailState"];
export type ChangeProposalCreate =
  components["schemas"]["ChangeProposalCreate"];

export const ENERGY_SORTS = ["cell", "-cell"] as const;

export type EnergySort = (typeof ENERGY_SORTS)[number];

export type EnergySendResult =
  | { kind: "created"; proposalId: string }
  | { kind: "exists"; proposalId: string };

const text = z.string().check(z.minLength(1));
const hour = z.int().check(z.gte(0), z.lte(23));
const instant = z.iso.datetime({ offset: true });

const windowSchema = z.object({
  start_hour: hour,
  end_hour: hour,
  weekdays: z.array(z.int().check(z.gte(1), z.lte(7))),
});

const guardrailSchema = z.object({
  kpi_name: text,
  limit: text,
  now: z.nullable(z.number()),
  unit: text,
  state: z.enum(guardrailStateValues),
});

const candidateSchema = z.object({
  id: z.uuid(),
  cell_id: z.int(),
  cell_name: text,
  site_name: text,
  kind: z.enum(energyCandidateKindValues),
  window: z.nullable(windowSchema),
  guardrails: z.array(guardrailSchema),
  proposal_id: z.nullable(z.uuid()),
  allowed_actions: z.array(z.literal("send_for_approval")),
  withheld_actions: z.array(
    z.object({
      action: text,
      code: z.enum(withheldActionCodeValues),
      reason: text,
      required_roles: z.array(text),
    }),
  ),
});

export const energyPageSchema = z.object({
  data: z.array(candidateSchema),
  next_cursor: z.nullable(text),
  granularity: z.enum(["hourly", "daily"]),
  as_of: z.nullable(instant),
  stale: z.nullable(
    z.object({ last_file_at: instant, usual_at: z.nullable(text) }),
  ),
});

export const proposalCreatedSchema = z.object({ id: z.uuid() });

export const proposalExistsSchema = z.object({ proposal_id: z.uuid() });
// D13's types from the contract and the Zod schemas of its read and its write (D13 §6).
