import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

const group = <K extends string>(keys: readonly K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

export const plansWordsSchema = z.object({
  title: word,
  line: word,
  zone: word,
  loading: word,
  errorTitle: word,
  sectionError: word,
  askAdmin: word,
  plan: group([
    "title",
    "errorTitle",
    "plan",
    "status",
    "period",
    "renews",
    "pilotEnds",
    "price",
    "notRenewing",
    "noPrice",
    "periodRange",
    "perCellMonth",
    "perMonth",
    "perYear",
    "change",
    "choose",
    "waiting",
    "active",
    "pilot",
    "pastDue",
    "cancelled",
    "invoice",
    "noPlan",
    "noPlanLine",
    "openLicence",
    "licenceReason",
  ]),
  panel: group([
    "title",
    "newPlan",
    "placeholder",
    "price",
    "cellLimit",
    "takesEffect",
    "noLimit",
    "cells",
    "submit",
    "submitEmpty",
    "cancel",
    "missing",
    "same",
  ]),
  banners: group([
    "pilotLead",
    "pilotBody",
    "pendingLead",
    "pendingBody",
    "dueLead",
    "dueBody",
    "partialLead",
    "partialBody",
  ]),
  limits: group([
    "title",
    "included",
    "of",
    "notCounted",
    "cells",
    "workspaces",
  ]),
  usage: group([
    "title",
    "errorTitle",
    "period",
    "caption",
    "workspace",
    "cells",
    "reports",
    "tokens",
    "total",
    "line",
    "notCounted",
    "empty",
    "emptyLine",
    "shown",
  ]),
  payment: group([
    "title",
    "card",
    "none",
    "note",
    "update",
    "updateName",
    "invoiceTitle",
    "invoiceLine",
    "notChanged",
  ]),
  invoices: group([
    "title",
    "errorTitle",
    "caption",
    "number",
    "date",
    "amount",
    "download",
    "downloadName",
    "empty",
    "emptyLine",
    "more",
    "moreFailed",
    "downloaded",
  ]),
  toasts: group([
    "changed",
    "changeFailed",
    "cardUpdated",
    "cardChecked",
    "cardFailed",
    "downloadFailed",
    "rateLimited",
    "forbidden",
    "retry",
  ]),
});

export type PlansWords = z.infer<typeof plansWordsSchema>;

const messagesSchema = z.object({
  admin: z.object({ plans: plansWordsSchema }),
});

export function plansWords(messages: unknown): PlansWords {
  return messagesSchema.parse(messages).admin.plans;
}
// The words of J18 (J18 §8), read from the admin.plans namespace on the server and checked by Zod.
