import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<const K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const top = group([
  "title",
  "line",
  "save",
  "saving",
  "nothingToSave",
  "saved",
  "viewOnlyLead",
  "viewOnly",
  "rateLimited",
  "error",
  "loading",
]);

const details = group([
  "title",
  "name",
  "nameHelp",
  "operator",
  "operatorHelp",
  "region",
  "regionHelp",
  "zone",
  "zoneHelp",
  "zoneLocked",
  "zonePlaceholder",
  "zoneChanged",
  "id",
  "idHelp",
]);

const kpis = group([
  "title",
  "hint",
  "kpi",
  "unit",
  "better",
  "target",
  "alarm",
  "higher",
  "lower",
  "higherIsBetter",
  "lowerIsBetter",
  "unitLine",
  "targetFor",
  "alarmFor",
  "noLimit",
  "emptyTitle",
  "emptyLine",
  "emptyAction",
  "error",
]);

const problems = group([
  "nameMissing",
  "operatorMissing",
  "regionMissing",
  "length80",
  "length120",
  "zoneMissing",
  "threshold",
  "stale",
  "number",
  "percent",
  "alarmHigher",
  "alarmLower",
]);

const wordsSchema = z.object({
  ...top.shape,
  details,
  health: group(["title", "threshold", "thresholdHelp", "stale", "staleHelp"]),
  kpis,
  banners: group([
    "conflictLead",
    "conflict",
    "partialLead",
    "partial",
    "saveFailed",
    "forbidden",
  ]),
  parts: group(["settings", "kpis"]),
  problems,
});

export type WorkspaceSettingsWords = z.infer<typeof wordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ "workspace-settings": wordsSchema }),
});

export function workspaceSettingsWords(
  messages: unknown,
): WorkspaceSettingsWords {
  return messagesSchema.parse(messages).settings["workspace-settings"];
}
// J6's words (J6 §8) from the settings.workspace-settings namespace, read on the server and checked by Zod.
