import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const verdictKeys = [
  "waiting_for_window",
  "checking",
  "pass",
  "fail",
  "not_enough_data",
] as const;

const formSchema = z.object({
  ...group(["title", "line", "summary", "summaryPlaceholder", "summaryHelp"])
    .shape,
  ...group(["cells", "cellsPlaceholder", "cellsHelp", "date", "time"]).shape,
  ...group(["whenHelp", "window", "windowSuffix", "windowHelp", "rollback"])
    .shape,
  ...group(["rollbackHelp", "rollbackCount", "reference"]).shape,
  ...group(["referencePlaceholder", "referenceHelp", "kpi", "kpiNone"]).shape,
  ...group(["kpiHelp", "cancel", "submit", "fieldLine"]).shape,
});

const changesListSchema = z.object({
  ...group(["title", "line", "register", "registerReason", "error"]).shape,
  ...group(["caption", "toast"]).shape,
  chips: group(["label", "all", "waiting", "pass", "fail", "not_enough_data"]),
  columns: group(["change", "cells", "done", "window", "verdict"]),
  origin: group([
    "fromEmail",
    "fromEmailStart",
    "emailLink",
    "byPerson",
    "byPersonStart",
    "agent",
  ]),
  cells: group(["many", "andMore"]),
  when: group(["at", "plannedFor", "planned", "cancelled", "notDone", "dash"]),
  window: z.object({ days: plural, to: text }),
  verdicts: group([...verdictKeys, "judged", "accepted", "notAccepted"]),
  card: group(["done", "window", "windowOpen"]),
  foot: group(["showing", "more", "moreFailed", "retry"]),
  announce: z.object({
    count: plural,
    more: plural,
    added: text,
    removed: text,
  }),
  judging: z.object({
    ...group(["title", "line", "pass", "passRule", "field", "foot"]).shape,
    rules: group([
      "before",
      "beforeValue",
      "after",
      "afterValue",
      "rates",
      "ratesValue",
      "levels",
      "levelsValue",
      "few",
      "fewValue",
    ]),
  }),
  form: formSchema,
  problems: group([
    "summaryMissing",
    "summaryLong",
    "cellsMissing",
    "unknownCell",
    "dateMissing",
    "timeMissing",
    "window",
    "rollbackLong",
    "referenceLong",
  ]),
  picker: group(["noMatch", "error", "retry", "remove", "chosen", "searching"]),
  failed: group([
    "lead",
    "timeout",
    "server",
    "network",
    "forbidden",
    "kept",
    "rateLimited",
  ]),
  empty: group([
    "title",
    "line",
    "action",
    "filteredTitle",
    "filteredLine",
    "filteredAction",
  ]),
});

export type ChangesWords = z.infer<typeof changesListSchema>;

export function changesWords(raw: unknown): ChangesWords {
  return z.object({ list: changesListSchema }).parse(raw).list;
}
// The words of D9 (D9 §8) from messages/en/changes/list.json, checked by Zod.
