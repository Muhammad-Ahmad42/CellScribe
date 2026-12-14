import {
  emailStateValues,
  emailTypeValues,
  holdReasonValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { DETAIL_STEPS } from "../schemas/emails-schema";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const names = <K extends string>(keys: readonly K[]) =>
  z.record(z.enum(keys as [K, ...K[]]), text);

const plural = group(["one", "other"]);

const emailsSchema = z.object({
  ...group([
    "title",
    "line",
    "heading",
    "hint",
    "caption",
    "typeLabel",
    "stateLabel",
    "dayLabel",
    "allTypes",
    "allStates",
    "clear",
    "error",
    "dash",
    "none",
    "unnamed",
    "receivedName",
    "from",
    "released",
    "announce",
  ]).shape,
  columns: group([
    "received",
    "from",
    "subject",
    "type",
    "confidence",
    "files",
    "state",
  ]),
  day: group(["group", "any", "previous", "next", "nextReason", "choose"]),
  time: group(["earlier"]),
  types: names(emailTypeValues),
  states: names(emailStateValues),
  confidence: group(["value", "not_yet", "held_at_gate"]),
  files: plural,
  subject: group(["open", "noAccess"]),
  steps: names(DETAIL_STEPS),
  holds: names(holdReasonValues),
  failures: group([
    "delivery_failed",
    "step_failed",
    "limit_reached",
    "needs_attention",
  ]),
  handed: group([
    "type_rule",
    "observe_level",
    "reply_rejected",
    "approval_expired",
    "low_confidence",
    "no_answer",
    "loop_guard",
  ]),
  sent: group(["own", "approved", "approvedBy"]),
  waiting: group(["line", "you", "minutes", "hours", "days"]),
  card: group(["sender", "type", "detail"]),
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: plural,
  }),
  empty: group([
    "title",
    "line",
    "action",
    "noSources",
    "filteredTitle",
    "filteredLine",
  ]),
});

export type EmailsWords = z.infer<typeof emailsSchema>;

export function emailsWords(raw: unknown): EmailsWords {
  return z.object({ emails: emailsSchema }).parse(raw).emails;
}
// The words of F2 (F2 §8) from the email-agent namespace, checked by Zod: its labels, the seven types and states, and the detail lines.
