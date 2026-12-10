import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const forecastSchema = z.object({
  ...group(["title", "crumbs", "networkHealth", "meta", "metaNone"]).shape,
  ...group(["heading", "hint", "groupLabel", "allGroups", "groupsError"]).shape,
  ...group(["retry", "caption", "cellSub", "pick", "underWeek", "atLimit"])
    .shape,
  ...group(["around", "vs", "dash", "notEnoughPill", "riskNow"]).shape,
  ...group(["nextHourFrom", "error", "needsRoles"]).shape,
  columns: group(["cell", "weeks", "trend", "nowVsLimit", "nextHour"]),
  weeks: plural,
  reasons: group([
    "not_near_limit",
    "no_recent_data",
    "not_enough_history",
    "hourly",
  ]),
  risk: group(["normal", "busy", "congested"]),
  spark: group(["falling", "rising", "none"]),
  foot: group(["showing", "more", "moreFailed", "retry"]),
  announce: z.object({ group: plural, cell: text, more: plural }),
  card: z.object({
    ...group(["head", "headline", "headlineAt", "view", "chart", "table"])
      .shape,
    ...group(["projection", "limit", "now", "change", "nextHour", "weekOf"])
      .shape,
    ...group(["projected", "open", "sentence", "sentenceNone"]).shape,
    ...group(["tableCaption", "chartError", "changeValue"]).shape,
  }),
  notEnough: group(["title", "cell", "all", "action"]),
  daily: group(["lead", "body"]),
  stale: group(["lead", "body"]),
  partial: z.object({ lead: plural, body: text }),
  empty: group([
    "title",
    "line",
    "action",
    "groupTitle",
    "groupLine",
    "groupAction",
  ]),
});

export type ForecastWords = z.infer<typeof forecastSchema>;

export function forecastWords(raw: unknown): ForecastWords {
  return z.object({ forecasts: forecastSchema }).parse(raw).forecasts;
}
// The words of D8 (D8 §8) from messages/en/network/forecasts.json, checked by Zod.
