import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const energySchema = z.object({
  ...group(["title", "line", "asOf", "caption", "error", "loading"]).shape,
  columns: group(["cell", "window", "candidate", "guardrails", "action"]),
  kinds: group(["low_traffic_window", "sleep_mode"]),
  window: group(["format", "range", "dash"]),
  states: group(["holds", "at_risk", "unknown", "atRiskLine", "unknownLine"]),
  row: group(["review", "waiting", "open", "openReason"]),
  review: group(["kpi", "limit", "now", "send", "note", "showing", "cellPage"]),
  empty: group(["title", "line"]),
  daily: group(["title", "line"]),
  stale: group(["lead", "line"]),
  toasts: group(["sent", "failed", "retry", "rateLimited"]),
  exists: group(["line", "open"]),
});

export type EnergyWords = z.infer<typeof energySchema>;

export function energyWords(raw: unknown): EnergyWords {
  return z.object({ "energy-savings": energySchema }).parse(raw)[
    "energy-savings"
  ];
}
// The words of D13 (D13 §8) from messages/en/changes/energy-savings.json, checked by Zod.
