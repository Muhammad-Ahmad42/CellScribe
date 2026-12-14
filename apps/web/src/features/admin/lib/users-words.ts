import * as z from "@/lib/zod";

import { type InviteWords, inviteWordsSchema } from "./invite-words";
import { forms, word } from "./page-words";

const group = <K extends string>(keys: readonly K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

const ACTIONS = ["deactivate", "reactivate", "resend", "withdraw"] as const;

export const usersPageWordsSchema = z.object({
  ...group(["title", "line", "invite", "hint", "loading", "errorTitle"]).shape,
  showMore: word,
  tabs: group([
    "label",
    "people",
    "invitations",
    "loading",
    "count",
    "countSpoken",
  ]),
  people: group([
    "caption",
    "list",
    "loading",
    "errorTitle",
    "person",
    "memberships",
    "state",
    "actions",
    "you",
    "noWorkspace",
    "orgAdmin",
    "active",
    "deactivated",
    "deactivatedBy",
    "membership",
    "membershipSpoken",
    "loaded",
    "moreFailed",
  ]),
  invitations: z.object({
    ...group([
      "caption",
      "list",
      "loading",
      "errorTitle",
      "email",
      "workspace",
      "role",
      "invitedBy",
      "state",
      "date",
      "actions",
      "rowLine",
      "loaded",
      "moreFailed",
    ]).shape,
    states: group(["waiting", "joined", "expired", "withdrawn"]),
    dates: group(["waiting", "expired", "joined", "withdrawn"]),
    empty: group(["title", "line", "action"]),
  }),
  actions: group(ACTIONS),
  names: group(ACTIONS),
  toasts: group([...ACTIONS, "openAccess", "retry", "openFailed", "verify"]),
  failed: group([...ACTIONS, "forbidden", "mfa"]),
  changed: group(ACTIONS),
  cause: group(["timeout", "network", "server", "rateLimited"]),
  deactivateDialog: z.object({
    ...group(["title", "body", "duty", "synced", "neverSynced"]).shape,
    ...group(["keep", "confirm"]).shape,
    devices: forms,
  }),
  withdrawDialog: group(["title", "body", "keep", "confirm"]),
});

export type UsersPageWords = z.infer<typeof usersPageWordsSchema>;
export type UsersWords = { page: UsersPageWords; invite: InviteWords };

const messagesSchema = z.object({
  settings: z.object({ users: z.looseObject({}) }),
  invitations: z.object({ invite: z.looseObject({}) }),
  states: z.object({ cause: z.looseObject({}) }),
});

export function usersWords(messages: unknown): UsersWords {
  const { settings, invitations, states } = messagesSchema.parse(messages);
  const invite = inviteWordsSchema.parse({
    ...invitations.invite,
    cause: states.cause,
  });
  return { page: usersPageWordsSchema.parse(settings.users), invite };
}
// J3's words from the server's messages (settings.users), checked by Zod, with O12's words for the dialog it opens.
