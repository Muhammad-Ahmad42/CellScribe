import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type AuditEntry = components["schemas"]["AuditEntry"];
export type AuditEntryPage = components["schemas"]["AuditEntryPage"];

export const auditPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      at: z.iso.datetime({ offset: true }),
      label: z.string().check(z.minLength(1)),
    }),
  ),
  total: z.int().check(z.gte(0)),
  next_cursor: z.nullable(z.string().check(z.minLength(1))),
});
// The Zod schema of listAuditEntries' answer (F3 §6): newest-first entries as when and label, with how many match.
