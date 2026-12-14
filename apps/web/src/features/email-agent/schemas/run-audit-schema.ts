import {
  auditActorKindValues,
  auditKindValues,
  type components,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type AuditEntry = components["schemas"]["AuditEntry"];
export type AuditEntryPage = components["schemas"]["AuditEntryPage"];

const text = () => z.string().check(z.minLength(1));

const actorSchema = z.object({
  kind: z.enum(auditActorKindValues),
  id: z.nullable(z.uuid()),
  label: text(),
  team_label: z.nullable(text()),
});

const targetSchema = z.nullable(
  z.object({
    label: text(),
    nav: z.nullable(
      z.object({
        nav_id: text(),
        params: z.record(z.string(), z.string()),
        query: z.optional(z.record(z.string(), z.string())),
      }),
    ),
  }),
);

export const auditPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      at: z.iso.datetime({ offset: true }),
      label: text(),
      seq: z.int().check(z.gte(1)),
      actor: actorSchema,
      kind: z.enum(auditKindValues),
      target: targetSchema,
    }),
  ),
  total: z.int().check(z.gte(0)),
  next_cursor: z.nullable(text()),
  actor_label: z.nullable(text()),
});
// The Zod schema of listAuditEntries' answer (F3 §6): newest-first entries with place, actor, kind and target.
