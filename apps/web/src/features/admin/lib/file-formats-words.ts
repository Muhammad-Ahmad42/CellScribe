import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

const group = <K extends string>(keys: readonly K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

export const fileFormatsWordsSchema = z.object({
  title: word,
  line: word,
  backToSetup: word,
  sources: word,
  loading: word,
  viewOnly: group(["lead", "body", "rolePlural"]),
  mapping: group([
    "title",
    "hint",
    "hintNoPack",
    "show",
    "all",
    "unmapped",
    "column",
    "example",
    "target",
    "state",
    "caption",
    "footer",
    "exampleCard",
    "targetName",
    "placeholder",
    "announce",
    "errorTitle",
  ]),
  states: group(["mapped", "notMapped", "ignored", "notInFile", "mappedIn"]),
  targets: group([
    "cell",
    "date",
    "value",
    "numerator",
    "denominator",
    "ignore",
  ]),
  empty: group(["title", "line", "upload"]),
  rules: group(["cellAndDate", "once", "pair", "weight", "noVolume"]),
  formulas: group([
    "title",
    "hint",
    "caption",
    "kpi",
    "unit",
    "better",
    "kind",
    "formula",
    "weight",
    "betterName",
    "kindName",
    "weightName",
    "notNeeded",
    "errorTitle",
  ]),
  better: group(["higher", "lower"]),
  kinds: group(["ratio", "sum", "mean", "max", "min", "availability"]),
  formulaText: group([
    "counters",
    "weighted",
    "sum",
    "mean",
    "max",
    "min",
    "availability",
    "none",
  ]),
  test: group([
    "action",
    "noFile",
    "needCellDate",
    "testing",
    "checking_file",
    "checking_columns",
    "reading_rows",
    "passedLead",
    "passedBody",
    "problemsLead",
    "problemsBody",
    "failedLead",
    "daysRange",
    "announcePassed",
    "announceProblems",
    "announceFailed",
    "startFailed",
    "running",
    "retry",
  ]),
  rejects: group([
    "title",
    "caption",
    "row",
    "column",
    "reason",
    "card",
    "showing",
    "more",
    "moreFailed",
  ]),
  save: group([
    "action",
    "nothing",
    "savedMap",
    "saved",
    "partialLead",
    "partialBody",
    "partMap",
    "conflictLead",
    "conflictBody",
    "failed",
    "rateLimited",
    "forbidden",
  ]),
  banners: group([
    "unmappedLead",
    "unmappedBody",
    "failedLead",
    "failedBody",
    "readableLead",
    "readableBody",
    "load",
    "loading",
    "openHealth",
    "loadFailed",
  ]),
});

export type FileFormatsWords = z.infer<typeof fileFormatsWordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ "file-formats": fileFormatsWordsSchema }),
});

export function fileFormatsWords(messages: unknown): FileFormatsWords {
  return messagesSchema.parse(messages).settings["file-formats"];
}
// The words of J8 (J8 §8), read from the settings.file-formats namespace on the server and checked by Zod.
