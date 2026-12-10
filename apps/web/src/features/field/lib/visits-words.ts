import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

export function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

export const plural = group(["one", "other"]);
const pair = z.tuple([text, text]);

const listSchema = z.object({
  ...group(["title", "line", "lineOwn", "plan", "planReason", "error"]).shape,
  loading: text,
  day: group(["group", "previous", "next", "choose"]),
  filters: group(["person", "allPeople", "unassigned", "state", "clear"]),
  states: group(["all", "not_assigned", "assigned", "in_progress", "done"]),
  kinds: group(["issue", "complaint", "change", "site"]),
  card: z.object({
    ...group(["notAssigned", "caption", "captionNone"]).shape,
    count: plural,
  }),
  columns: group([
    "due",
    "site",
    "reason",
    "tests",
    "state",
    "sessions",
    "actions",
  ]),
  row: z.object({
    ...group(["atPoints", "route", "dueName", "change", "site"]).shape,
    cells: plural,
    points: plural,
  }),
  sessions: group([
    "none",
    "synced",
    "mixed",
    "show",
    "hide",
    "range",
    "open",
    "openName",
    "pillSynced",
    "pillArriving",
    "last",
    "notEnded",
    "list",
  ]),
  assign: group([
    "assign",
    "reassign",
    "assignName",
    "reassignName",
    "menu",
    "none",
    "done",
    "failed",
    "retry",
    "hasSessions",
    "changed",
    "rateLimited",
  ]),
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: plural,
  }),
  empty: group([
    "dayTitle",
    "dayLine",
    "neverTitle",
    "neverLine",
    "filteredTitle",
    "filteredLine",
    "ownTitle",
    "ownLine",
    "plan",
  ]),
  announce: z.object({
    ...group(["assigned", "planned"]).shape,
    visits: plural,
  }),
  side: z.object({
    ...group(["label", "title", "line", "info"]).shape,
    rules: z.object({
      plan: pair,
      phone: pair,
      sessions: pair,
      offline: pair,
    }),
  }),
});

export type VisitsWords = z.infer<typeof listSchema>;

export function visitsWords(raw: unknown): VisitsWords {
  return z.object({ visits: listSchema }).parse(raw).visits;
}
// The words of K13's list (K13 §8) from the field namespace, checked by Zod.
