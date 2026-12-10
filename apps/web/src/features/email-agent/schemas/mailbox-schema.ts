import {
  type components,
  mailboxKindValues,
  mailboxStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Mailbox = components["schemas"]["Mailbox"];
export type MailboxPage = components["schemas"]["MailboxPage"];

const instant = () => z.iso.datetime({ offset: true });

export const mailboxSchema = z.object({
  id: z.uuid(),
  address: z.email(),
  kind: z.enum(mailboxKindValues),
  state: z.enum(mailboxStateValues),
  state_since: instant(),
  last_received_at: z.nullable(instant()),
});

export const mailboxPageSchema = z.object({
  data: z.array(mailboxSchema),
  next_cursor: z.nullable(z.string().check(z.minLength(1))),
});
// The Zod schemas of listMailboxes' answer (F1 §6): a connected mailbox with its state and last email, and a cursor page of them.
