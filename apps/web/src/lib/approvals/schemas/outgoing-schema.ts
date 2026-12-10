import {
  type components,
  outgoingMessageSubject_typeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type OutgoingMessage = components["schemas"]["OutgoingMessage"];
export type OutgoingRecipient = components["schemas"]["OutgoingRecipient"];

const text = () => z.string().check(z.minLength(1));
const count = () => z.int().check(z.gte(0));

const recipientSchema = z.object({
  label: text(),
  address: z.nullable(text()),
  list_id: z.nullable(z.uuid()),
  member_count: z.nullable(count()),
  external: z.boolean(),
});

export const outgoingSchema = z.object({
  approval_id: z.uuid(),
  subject_type: z.enum(outgoingMessageSubject_typeValues),
  to: z.array(recipientSchema).check(z.minLength(1)),
  cc: z.array(recipientSchema),
  subject: text(),
  body: z.object({ html: text(), text: text() }),
  attachments: z.array(
    z.object({ name: text(), size_bytes: count(), media_type: text() }),
  ),
  number_check: z.object({ matched: count(), total: count() }),
  content_hash: text(),
});
// The Zod shape of GET /approvals/{approvalId}/outgoing (O6 §6): the message as it will be sent, parsed at the service edge.
