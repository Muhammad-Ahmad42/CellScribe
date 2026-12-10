import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));
const forms = z.object({ one: text, other: text });

function shape<const K extends string>(keys: readonly K[]) {
  return Object.fromEntries(keys.map((key) => [key, text])) as Record<
    K,
    typeof text
  >;
}

const group = <const K extends string>(keys: readonly K[]) =>
  z.object(shape(keys));

const schema = z.object({
  head: group([
    "title",
    "line",
    "close",
    "restored",
    "startAgain",
    "chunkFailed",
    "creating",
    "loading",
  ]),
  period: group(["legend", "first", "last", "help"]),
  covers: z.object({
    ...shape([
      "legend",
      "all",
      "groups",
      "cells",
      "region",
      "cluster",
      "vendor",
      "custom",
      "names",
      "namesPlaceholder",
      "namesHelp",
      "noGroups",
      "groupsFailed",
      "scheduleLine",
      "retry",
    ]),
    groupCount: forms,
    namesCount: forms,
  }),
  kpis: group(["legend", "all", "chosen", "label", "count", "failed", "retry"]),
  sends: group(["label", "none", "help", "open", "empty", "failed", "retry"]),
  formats: group(["legend", "excel", "pdf", "look", "light", "dark"]),
  schedule: z.object({
    ...shape([
      "box",
      "line",
      "needs",
      "often",
      "daily",
      "dailyLine",
      "weekly",
      "weeklyLine",
      "monthly",
      "monthlyLine",
      "day",
      "dayPlaceholder",
      "monthDay",
      "monthDayPlaceholder",
      "time",
      "timeHelp",
    ]),
    ordinal: group(["one", "two", "few", "other"]),
  }),
  actions: group(["create", "createSchedule", "cancel"]),
  problems: group([
    "firstMissing",
    "lastMissing",
    "dayLimit",
    "lastBefore",
    "tooLong",
    "groupsMissing",
    "namesMissing",
    "kpisMissing",
    "listMissing",
    "formatsMissing",
    "weekdayMissing",
    "monthDayMissing",
    "timeFormat",
    "noAnalysedDay",
    "listNotUsable",
    "unknownCells",
  ]),
  banner: group(["failed", "timeout", "rateLimited", "forbidden"]),
  toast: group(["none", "sent", "held", "schedule", "open"]),
});

export type NewReportWords = z.infer<typeof schema>;

export function newReportWords(raw: unknown): NewReportWords {
  return schema.parse(raw);
}
// O10's words (O10 §8), read once on the server from the reports namespace's newReport group and checked by Zod.
