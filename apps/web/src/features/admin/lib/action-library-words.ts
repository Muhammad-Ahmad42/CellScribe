import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const wordsSchema = z.object({
  ...group([
    "title",
    "line",
    "add",
    "addFor",
    "backToSetup",
    "loading",
    "errorTitle",
  ]).shape,
  viewOnly: group(["lead", "line"]),
  toolbar: group([
    "families",
    "all",
    "allName",
    "family",
    "familyName",
    "actionsOne",
    "actionsOther",
    "retired",
    "noRetired",
    "shownOne",
    "shownOther",
  ]),
  card: group([
    "title",
    "countNone",
    "countOne",
    "countOther",
    "none",
    "orphanTitle",
    "orphanCode",
  ]),
  row: group([
    "ownerLine",
    "hint",
    "added",
    "changed",
    "retiredLine",
    "you",
    "retired",
    "edit",
    "editName",
    "retire",
    "retireName",
  ]),
  empty: group(["title", "line"]),
  noCauses: group(["title", "line"]),
  form: group([
    "newTitle",
    "editTitle",
    "editName",
    "cause",
    "causeOption",
    "choose",
    "action",
    "actionHelp",
    "owner",
    "ownerHelp",
    "reference",
    "referenceHelp",
    "hints",
    "hintsHelp",
    "parameter",
    "hint",
    "removeHint",
    "addHint",
    "preview",
    "add",
    "save",
    "cancel",
  ]),
  parameters: group([
    "tilt",
    "power",
    "handover_offset",
    "load_balancing",
    "carrier_aggregation",
  ]),
  rules: group([
    "causeMissing",
    "actionMissing",
    "actionShort",
    "actionLong",
    "ownerMissing",
    "ownerLong",
    "referenceLong",
    "hintMissing",
    "hintLong",
    "hintRepeated",
    "titleTaken",
  ]),
  conflict: group(["lead", "line"]),
  retire: group(["title", "body", "confirm", "keep", "openFailed"]),
  toasts: group([
    "added",
    "saved",
    "retired",
    "addFailed",
    "saveFailed",
    "retireFailed",
    "timeout",
    "network",
    "server",
    "retry",
    "gone",
    "forbidden",
    "rateLimited",
  ]),
});

export type ActionLibraryWords = z.infer<typeof wordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ "action-library": wordsSchema }),
});

export function actionLibraryWords(messages: unknown): ActionLibraryWords {
  return messagesSchema.parse(messages).settings["action-library"];
}
// J13's words (J13 §4, §7, §8, §9) from the settings.action-library namespace, read on the server and checked by Zod.
