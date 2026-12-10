import * as z from "@/lib/zod";

import { type InviteWords, inviteWordsSchema } from "./invite-words";
import { type PageWords, pageWordsSchema } from "./page-words";

export type { InviteWords, PageWords };

export type InvitationWords = { page: PageWords; invite: InviteWords };

const messagesSchema = z.object({
  invitations: z.object({ page: pageWordsSchema, invite: z.looseObject({}) }),
  states: z.object({ cause: z.looseObject({}) }),
});

export function invitationWords(messages: unknown): InvitationWords {
  const { invitations, states } = messagesSchema.parse(messages);
  const invite = inviteWordsSchema.parse({
    ...invitations.invite,
    cause: states.cause,
  });
  return { page: invitations.page, invite };
}
// The words of B6 and O12 together, from the server's messages: the page's, and the form's with the shared cause lines.
