import { type components, replyKindValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type SentReply = components["schemas"]["SentReply"];
export type SentReplyPage = components["schemas"]["SentReplyPage"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });

const recipientSchema = z.object({
  kind: z.enum(["list", "person"]),
  label: text(),
  count: z.int().check(z.gte(1)),
});

const sentReplySchema = z.object({
  id: z.uuid(),
  subject: text(),
  thread_subject: z.string(),
  kind: z.enum(replyKindValues),
  recipients: z.array(recipientSchema).check(z.minLength(1)),
  release: z.enum(["on_its_own", "approved", "edited_and_approved"]),
  approver: z.nullable(z.object({ id: z.uuid(), name: text() })),
  sent_at: instant(),
  email_id: z.uuid(),
});

export const sentReplyPageSchema = z.object({
  data: z.array(sentReplySchema),
  next_cursor: z.nullable(text()),
  stale: z.nullable(
    z.object({
      last_file_at: instant(),
      usual_at: z.nullable(z.string()),
    }),
  ),
});
// The Zod schema of listReplies' answer (F6 §6): one page of sent replies with the cursor of the next and the list's stale mark.
