import * as z from "@/lib/zod";

import { group, plural, text } from "./word-schemas";

const startSchema = z.object({
  ...group([
    "title",
    "line",
    "error",
    "failed",
    "timeout",
    "rateLimited",
    "starting",
    "started",
    "cancel",
    "run",
    "continue",
  ]).shape,
  data: group(["legend", "loaded", "files", "help", "noDays"]),
  days: z.object({
    ...group([
      "legend",
      "first",
      "last",
      "help",
      "fromFiles",
      "option",
      "optionNoHealth",
    ]).shape,
    files: plural,
  }),
  cells: z.object({
    ...group([
      "legend",
      "all",
      "group",
      "list",
      "groupLabel",
      "groupPlaceholder",
      "groupOption",
      "groupsFailed",
      "retry",
      "noGroups",
      "names",
      "namesPlaceholder",
      "namesHelp",
      "includeAgain",
      "included",
    ]).shape,
    groupCells: plural,
    namesCount: plural,
    excluded: plural,
    kinds: group(["region", "cluster", "vendor", "custom"]),
  }),
  kpis: z.object({
    ...group(["legend", "all", "chosen", "find", "option", "count"]).shape,
    shown: plural,
  }),
  problems: group([
    "firstDay",
    "lastDay",
    "lastBeforeFirst",
    "group",
    "names",
    "kpis",
  ]),
  analysed: z.object({
    ...group(["oneLead", "severalLead", "severalBody"]).shape,
    oneBody: plural,
  }),
  side: z.object({ title: text, steps: z.array(text), zone: text }),
});

const treeSchema = z.object({ start: startSchema });

export type StartWords = z.infer<typeof startSchema>;

export type StartPageWords = StartWords & {
  crumbs: string;
  listCrumb: string;
};

export function startWords(analyses: unknown): StartWords {
  return treeSchema.parse(analyses).start;
}
// E2's words (E2 §8), read once on the server from the analyses namespace and checked by Zod.
