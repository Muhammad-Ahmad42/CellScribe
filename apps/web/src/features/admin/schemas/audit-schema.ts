import {
  auditActorKindValues,
  auditKindValues,
  type components,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type AuditEntry = components["schemas"]["AuditEntry"];
export type AuditEntryPage = components["schemas"]["AuditEntryPage"];
export type AuditActor = components["schemas"]["AuditActor"];
export type AuditKind = components["schemas"]["AuditKind"];
export type AuditTarget = components["schemas"]["AuditTarget"];
export type AuditEventDetail = components["schemas"]["AuditEventDetail"];
export type AuditDetailRow = components["schemas"]["AuditDetailRow"];
export type AuditChain = components["schemas"]["AuditChain"];
export type AuditCheckAccepted = components["schemas"]["AuditCheckAccepted"];

export interface AuditFilters {
  actor?: string;
  kind?: AuditKind;
  since?: string;
  until?: string;
  cursor?: string;
  limit?: number;
}

const text = () => z.string().check(z.minLength(1));
const seq = () => z.number().check(z.int(), z.nonnegative());

const actorSchema = z.looseObject({
  kind: z.enum(auditActorKindValues),
  id: z.nullable(text()),
  label: text(),
  team_label: z.nullable(z.string()),
});

const targetSchema = z.nullable(
  z.looseObject({
    label: text(),
    nav: z.nullable(
      z.looseObject({
        nav_id: text(),
        params: z.record(z.string(), z.string()),
      }),
    ),
  }),
);

export const auditPageSchema = z.looseObject({
  data: z.array(
    z.looseObject({
      id: text(),
      at: text(),
      label: text(),
      seq: z.optional(seq()),
      actor: z.optional(actorSchema),
      kind: z.optional(z.enum(auditKindValues)),
      target: z.optional(targetSchema),
    }),
  ),
  total: seq(),
  next_cursor: z.nullable(text()),
  actor_label: z.optional(z.nullable(z.string())),
});

export const auditDetailSchema = z.looseObject({
  seq: seq(),
  at: text(),
  actor: actorSchema,
  label: text(),
  kind: z.enum(auditKindValues),
  target: targetSchema,
  detail_rows: z.array(z.looseObject({ label: text(), value: z.string() })),
  prev_hash: text(),
  hash: text(),
  org_ref: z.boolean(),
});

export const auditChainSchema = z.looseObject({
  first_seq: z.nullable(seq()),
  last_seq: z.nullable(seq()),
  retention_years: seq(),
  prompt_retention_days: seq(),
  archived_years: z.array(seq()),
  check_running: z.boolean(),
  allowed_actions: z.array(z.string()),
});

export const auditAcceptedSchema = z.looseObject({
  job: z.looseObject({ id: text() }),
});
// J14's types from the contract (J14 §6) and the Zod checks the live service runs on each answer: the page, one event, the chain, a check.
