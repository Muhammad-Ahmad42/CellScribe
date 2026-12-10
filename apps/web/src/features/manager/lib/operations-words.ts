import { emailTypeValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const operationsSchema = z.object({
  ...group(["title", "line", "loadFailed", "dash", "range"]).shape,
  zone: group(["tip", "hidden"]),
  period: z.object({
    ...group(["label", "7d", "14d", "30d", "showing", "failed"]).shape,
    inline: group(["7d", "14d", "30d"]),
  }),
  cards: group([
    "emails",
    "sentOwn",
    "reports",
    "health",
    "replies",
    "repliesHidden",
    "ofTotal",
    "late",
    "noneLate",
    "noEmails",
  ]),
  emails: z.object({
    ...group(["title", "open", "caption", "frame", "listLine", "linkName"])
      .shape,
    columns: group(["type", "emails", "own", "approved"]),
    types: group(emailTypeValues),
  }),
  replies: group(["title", "own", "approved", "open"]),
  reports: group([
    "title",
    "onTime",
    "late",
    "notDelivered",
    "open",
    "lateTip",
  ]),
  health: group([
    "title",
    "hint",
    "hintShort",
    "viewName",
    "chart",
    "table",
    "notEnough",
    "legend",
    "label",
    "caption",
    "day",
    "score",
    "gap",
    "error",
  ]),
  banners: group([
    "partialLead",
    "partialBody",
    "partialAction",
    "staleLead",
    "staleBody",
    "staleAction",
  ]),
  empty: group(["title", "line"]),
});

export type OperationsWords = z.infer<typeof operationsSchema>;

export function operationsWords(raw: unknown): OperationsWords {
  return z.object({ operations: operationsSchema }).parse(raw).operations;
}
// The words of H3 (H3 §8) from messages/en/manager/operations.json, checked by Zod.
