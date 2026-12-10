import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const overviewSchema = z.object({
  ...group(["title", "line", "lineNoDay", "workload", "operations"]).shape,
  ...group(["loadFailed", "dash"]).shape,
  zone: group(["tip", "hidden"]),
  health: group([
    "heading",
    "hint",
    "hintShort",
    "viewName",
    "cards",
    "table",
    "error",
    "notEnough",
  ]),
  cards: group([
    "availability",
    "critical",
    "major",
    "users",
    "attempts",
    "target",
    "ofIssues",
    "belowTarget",
    "criticalPill",
    "majorPill",
    "trend",
  ]),
  table: group(["caption", "day"]),
  banners: group([
    "partialLead",
    "partialBody",
    "partialAction",
    "staleLead",
    "staleBody",
    "staleAction",
  ]),
  empty: group(["title", "line", "action"]),
  viewOnly: group(["lead", "body"]),
});

export type ManagerOverviewWords = z.infer<typeof overviewSchema>;

export function managerOverviewWords(raw: unknown): ManagerOverviewWords {
  return z.object({ overview: overviewSchema }).parse(raw).overview;
}
// The words of H1 (H1 §8) from messages/en/manager/overview.json, checked by Zod.
