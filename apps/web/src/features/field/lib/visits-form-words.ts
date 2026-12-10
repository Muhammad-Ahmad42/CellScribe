import * as z from "@/lib/zod";

import { group, plural } from "./visits-words";

const formSchema = z.object({
  ...group(["title", "line", "cancel", "submit"]).shape,
  kind: group(["label", "issue", "complaint", "change", "site"]),
  change: group(["label", "first", "help", "reasonFill"]),
  cells: group([
    "label",
    "placeholder",
    "help",
    "list",
    "searching",
    "none",
    "failed",
    "retry",
    "remove",
    "added",
    "removed",
    "chosen",
  ]),
  reason: group(["label", "placeholder", "help"]),
  day: group(["label", "help"]),
  time: group(["label", "help"]),
  assignee: group(["label", "later", "none"]),
  testPlan: group(["label"]),
  where: group(["label", "points", "route"]),
  points: z.object({
    ...group(["label", "caption", "failed", "retry", "loading", "noCells"])
      .shape,
    count: plural,
    headers: group(["point", "cell", "place"]),
  }),
  notEnough: group(["title", "description", "action"]),
  problems: group([
    "change",
    "cells",
    "oneSite",
    "unknownCell",
    "reason",
    "reasonLong",
    "day",
    "dayPast",
    "time",
    "plan",
    "assignee",
  ]),
  banner: group([
    "lead",
    "timeout",
    "failed",
    "kept",
    "forbidden",
    "rateLimited",
  ]),
  toasts: group(["planned", "plannedFor"]),
  changeCard: group(["title", "summary", "open", "mist", "noCells"]),
  changeClosed: group(["lead", "body"]),
});

export type VisitsFormWords = z.infer<typeof formSchema>;

export function visitsFormWords(raw: unknown): VisitsFormWords {
  return z.object({ "visits-form": formSchema }).parse(raw)["visits-form"];
}
// The words of K13's plan form and change card (K13 §8) from the field namespace, checked by Zod.
