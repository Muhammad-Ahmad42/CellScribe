import { replyKindValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const names = <K extends string>(keys: readonly K[]) =>
  z.record(z.enum(keys as [K, ...K[]]), text);

const plural = group(["one", "other"]);

const sentSchema = z.object({
  ...group([
    "title",
    "line",
    "heading",
    "hint",
    "caption",
    "clear",
    "error",
    "dash",
    "dashReason",
    "you",
    "unnamed",
    "sentName",
    "sentAt",
  ]).shape,
  export: group([
    "button",
    "busy",
    "empty",
    "done",
    "heard",
    "failed",
    "tooLarge",
  ]),
  columns: group(["reply", "to", "released", "approvedBy", "sent"]),
  kinds: names(replyKindValues),
  kindChips: names(replyKindValues),
  release: group(["group", "all", "on_its_own", "after_approval"]),
  kind: group(["group"]),
  day: group([
    "group",
    "label",
    "any",
    "previous",
    "next",
    "nextReason",
    "choose",
  ]),
  released: group(["on_its_own", "approved", "edited_and_approved"]),
  row: z.object({
    ...group(["thread", "more", "run", "runFor", "noRun"]).shape,
    people: plural,
  }),
  card: group(["to", "approvedBy"]),
  foot: z.object({
    ...group(["more", "moreFailed"]).shape,
    showing: plural,
  }),
  empty: group([
    "title",
    "line",
    "action",
    "noEmails",
    "filteredTitle",
    "filteredLine",
  ]),
  stale: group(["lead", "body"]),
});

export type SentWords = z.infer<typeof sentSchema>;

export function sentWords(raw: unknown): SentWords {
  return z.object({ sent: sentSchema }).parse(raw).sent;
}
// The words of F6 (F6 §8) from the email-agent namespace, checked by Zod: its labels, the release and kind words, and its states.
