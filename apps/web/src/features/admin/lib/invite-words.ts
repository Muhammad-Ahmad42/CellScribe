import * as z from "@/lib/zod";

import { forms, word } from "./page-words";

const names = [
  "title",
  "line",
  "close",
  "person",
  "email",
  "emailPlaceholder",
  "remove",
  "removePerson",
  "role",
  "rolePlaceholder",
  "workspaces",
  "add",
  "addLimit",
  "help",
  "cancel",
  "send",
  "sendOne",
  "sendMany",
  "sending",
  "added",
  "removed",
  "removedPerson",
  "loading",
  "optionsFailed",
  "retry",
  "sendFailed",
  "timeout",
  "forbidden",
  "mfaLead",
  "mfa",
  "verify",
  "chunkFailed",
] as const;

const problemNames = [
  "emailMissing",
  "emailFormat",
  "emailLength",
  "duplicate",
  "alreadyMember",
  "waiting",
  "roleMissing",
  "roleNotOffered",
  "roleListed",
  "workspaceMissing",
] as const;

const shape = <K extends string>(keys: readonly K[]) =>
  Object.fromEntries(keys.map((key) => [key, word])) as Record<K, typeof word>;

export const inviteWordsSchema = z.object({
  ...shape(names),
  people: forms,
  invitations: forms,
  sent: forms,
  problems: z.object(shape(problemNames)),
  cause: z.object(
    shape(["timeout", "network", "server", "rateLimited"] as const),
  ),
});

export type InviteWords = z.infer<typeof inviteWordsSchema>;
// The words of O12 (O12 §8), read from the invitations namespace on the server and checked by Zod, with the shared cause lines.
