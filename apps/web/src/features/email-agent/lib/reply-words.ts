import { emailTypeValues, replyKindValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const forms = group(["one", "other"]);

const replyNamespace = z.object({
  kinds: z.record(z.enum(replyKindValues), word),
  emailTypes: z.record(z.enum(emailTypeValues), word),
  header: group(["meta", "openRun", "noRun"]),
  banner: group([
    "waitingLead",
    "waitingYou",
    "waitingOthers",
    "sentLeadYou",
    "sentLead",
    "sent",
    "sendingLeadYou",
    "sendingLead",
    "sending",
    "failedLead",
    "failedYou",
    "failed",
    "openQueue",
    "rejectedLeadYou",
    "rejectedLead",
    "rejected",
    "complaintBack",
    "expiredLead",
    "expired",
  ]),
  partial: group(["lead", "line", "open"]),
  incoming: group([
    "today",
    "yesterday",
    "dated",
    "timeName",
    "releasedBy",
    "bodyFailed",
  ]),
  draft: group([
    "title",
    "writtenBy",
    "editedBy",
    "you",
    "match",
    "subject",
    "attached",
    "hint",
    "heldLead",
    "held",
    "heldOne",
    "figureName",
    "fact",
    "value",
  ]),
  actions: group([
    "approve",
    "edit",
    "reject",
    "save",
    "cancel",
    "needsRoles",
    "sendHeld",
    "rejectLabel",
  ]),
  editor: group([
    "label",
    "openFailed",
    "help",
    "missing",
    "tooLong",
    "saveFailedLead",
    "saveForbidden",
    "saved",
    "savedAnnounce",
    "changedLead",
    "changedSave",
    "changedDecide",
  ]),
  recipients: group(["title", "from", "to", "cc", "outside"]),
  release: group([
    "title",
    "drafted",
    "checked",
    "checkedFailed",
    "edited",
    "editedYou",
    "waitingYou",
    "waitingFor",
    "approvedYou",
    "approved",
    "rejectedYou",
    "rejected",
    "expired",
    "send",
    "sending",
    "sent",
    "sendFailed",
    "notSent",
    "done",
    "current",
    "to_do",
    "failed",
    "stopped",
    "timeName",
  ]),
  figures: group(["title", "noCause", "sourceName"]),
  states: group(["loading", "errorTitle"]),
  toasts: z.object({
    ...group([
      "alreadyDecided",
      "failed",
      "forbidden",
      "rejectForbidden",
      "rateLimited",
      "gone",
      "retry",
    ]).shape,
    causes: group(["timeout", "network", "server"]),
  }),
  announce: group(["sent", "approved", "rejected", "edited"]),
  time: z.object({
    ...group(["minutes", "hours", "days"]).shape,
    minutesLong: forms,
    hoursLong: forms,
    daysLong: forms,
  }),
});

const messagesSchema = z.object({
  "email-agent": replyNamespace,
  states: z.object({
    cause: group(["timeout", "network", "server", "rateLimited"]),
    reference: word,
    retry: word,
  }),
});

export type ReplyWords = z.infer<typeof replyNamespace> & {
  shared: z.infer<typeof messagesSchema>["states"];
  crumbs: {
    page: string;
    label: string;
    emailAgent: string;
    approvals: string;
    sentReplies: string;
    complaints: string;
    document: string;
  };
};

export function replyWords(
  messages: unknown,
  crumbs: ReplyWords["crumbs"],
): ReplyWords {
  const parsed = messagesSchema.parse(messages);
  return { ...parsed["email-agent"], shared: parsed.states, crumbs };
}
// F5's words (F5 §8): the email-agent namespace and the shared cause lines, checked by Zod on the server, with the crumbs' titles.
