import {
  agentAutonomyValues,
  emailTypeValues,
  mailboxStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const names = <K extends string>(keys: readonly K[]) =>
  z.record(z.enum(keys as [K, ...K[]]), word);

const page = group(["name", "line"]);

const overviewSchema = z.object({
  ...group(["title", "line", "openEmails", "error", "dash", "noAccess"]).shape,
  count: group(["none", "one", "other"]),
  outcomes: z.object({
    ...group(["heading", "hint", "linkName", "figureName"]).shape,
    sent: group(["label", "meta", "link"]),
    waiting: group(["label", "meta", "none", "link"]),
    quarantined: group(["label", "one", "other", "none", "link"]),
    failed: group(["label", "one", "other", "none", "link"]),
  }),
  types: z.object({
    ...group(["title", "caption", "linkOne", "linkOther", "error"]).shape,
    columns: group(["type", "emails", "rule"]),
  }),
  empty: group(["title", "line", "lineNoSources", "action", "noAccess"]),
  mailbox: z.object({
    ...group([
      "title",
      "lastEmailName",
      "noEmail",
      "none",
      "error",
      "settings",
      "sources",
      "noSettings",
    ]).shape,
    rows: group(["mailbox", "address", "lastEmail", "level"]),
    states: names(mailboxStateValues),
  }),
  level: group([
    "lead",
    ...agentAutonomyValues,
    "observeLine",
    "adviseLine",
    "act_with_approvalLine",
  ]),
  banners: group([
    "disconnectedLead",
    "disconnected",
    "pausedLead",
    "paused",
    "staleLead",
    "stale",
    "staleNoUsual",
    "sources",
    "checkSources",
  ]),
  pages: z.object({
    title: word,
    emails: page,
    jobs: page,
    replies: page,
    quarantine: page,
    complaints: page,
  }),
});

const messagesSchema = z.object({
  overview: overviewSchema,
  emails: z.object({ types: names(emailTypeValues) }),
});

type Parsed = z.infer<typeof messagesSchema>;

export type OverviewWords = Parsed["overview"] & {
  typeNames: Parsed["emails"]["types"];
};

export function overviewWords(raw: unknown): OverviewWords {
  const { overview, emails } = messagesSchema.parse(raw);
  return { ...overview, typeNames: emails.types };
}
// The words of F1 (F1 §8) from the email-agent namespace, checked by Zod, with F2's seven type words.
