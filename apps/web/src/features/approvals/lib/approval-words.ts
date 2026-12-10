import { approvalSubjectTypeValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  return z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );
}

const forms = group(["one", "other"]);
const typeWords = group(["one", "many", "object", "view"]);

export const approvalWordsSchema = z.object({
  title: word,
  line: word,
  level: group([
    "pill",
    "observe",
    "advise",
    "act_with_approval",
    "bannerLead",
    "bannerObserve",
    "bannerAdvise",
    "bannerActWithApproval",
  ]),
  tabs: group(["label", "waitingForYou", "waitingForOthers", "decidedToday"]),
  chips: group(["label", "all"]),
  types: z.record(z.enum(approvalSubjectTypeValues), typeWords),
  severity: group(["critical", "major", "minor"]),
  card: group([
    "numberCheck",
    "heldBackOne",
    "heldBackOther",
    "built",
    "builtName",
    "waiting",
    "whyItWaits",
    "review",
    "reviewName",
    "reviewHeld",
    "sendHeld",
    "approve",
    "approveName",
    "approveAndSend",
    "approveAndSendName",
    "reject",
    "rejectName",
    "showMore",
    "moreFailed",
    "needsRole",
  ]),
  time: z.object({
    minutes: word,
    hours: word,
    days: word,
    minutesLong: forms,
    hoursLong: forms,
    daysLong: forms,
    zone: word,
  }),
  others: group(["item", "waitingFor", "why", "waiting", "waitingForName"]),
  decided: group([
    "item",
    "decision",
    "by",
    "at",
    "you",
    "byName",
    "approved",
    "approvedAndSent",
    "editedAndApproved",
    "editedAndSent",
    "rejected",
    "expired",
    "expiredBy",
  ]),
  rules: group(["title", "line", "onTheirOwn", "errorTitle"]),
  states: group([
    "loading",
    "errorTitle",
    "emptyTitle",
    "emptyLine",
    "emptyAction",
    "filteredTitle",
    "filteredLine",
    "filteredAction",
    "othersEmptyTitle",
    "othersEmptyLine",
    "decidedEmptyTitle",
    "decidedEmptyLine",
    "viewOnlyLead",
    "viewOnly",
    "changedLead",
    "changed",
  ]),
  toasts: z.object({
    ...group([
      "approved",
      "rejected",
      "failed",
      "forbidden",
      "rateLimited",
      "alreadyDecided",
      "gone",
      "retry",
      "rejectForbidden",
    ]).shape,
    causes: group(["timeout", "network", "server"]),
  }),
  home: z.object({
    ...group([
      "title",
      "open",
      "errorTitle",
      "emptyTitle",
      "emptyLine",
      "loading",
      "checkedAt",
    ]).shape,
    countName: forms,
  }),
});

export type ApprovalWords = z.infer<typeof approvalWordsSchema>;
const partStatesSchema = z.object({
  cause: group(["timeout", "network", "server", "rateLimited"]),
  reference: word,
  retry: word,
});

export type HomeApprovalWords = Pick<
  ApprovalWords,
  "home" | "types" | "time" | "toasts"
> & { states: z.infer<typeof partStatesSchema> };

const messagesSchema = z.object({ approvals: approvalWordsSchema });
const homeSchema = z.object({
  approvals: approvalWordsSchema,
  states: partStatesSchema,
});

export function approvalWords(messages: unknown): ApprovalWords {
  return messagesSchema.parse(messages).approvals;
}

export function homeApprovalWords(messages: unknown): HomeApprovalWords {
  const { approvals, states } = homeSchema.parse(messages);
  const { home, types, time, toasts } = approvals;
  return { home, types, time, toasts, states };
}
// The approvals namespace (E7 §8, D1 §8) checked by Zod on the server, then passed down to the client parts as plain words.
