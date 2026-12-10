import * as z from "@/lib/zod";

import { cardsSchema } from "./run-words-cards";
import { word } from "./run-words-group";
import { pageSchema } from "./run-words-page";

const runSchema = z.object({ ...pageSchema.shape, ...cardsSchema.shape });

const messagesSchema = z.object({
  "email-agent": z.object({
    run: runSchema,
    emailTypes: z.record(z.string(), word),
    emails: z.object({ states: z.record(z.string(), word) }),
  }),
});

export type RunWords = z.infer<typeof runSchema> & {
  emailTypes: Record<string, string>;
  stateWords: Record<string, string>;
  crumbs: {
    label: string;
    emailAgent: string;
    emails: string;
    approvals: string;
    document: string;
  };
};

export function runWords(
  messages: unknown,
  crumbs: RunWords["crumbs"],
): RunWords {
  const parsed = messagesSchema.parse(messages)["email-agent"];
  const { run, emailTypes, emails } = parsed;
  return { ...run, emailTypes, stateWords: emails.states, crumbs };
}
// F3's words (F3 §8) from the email-agent namespace, checked by Zod on the server, with the crumbs' titles.
