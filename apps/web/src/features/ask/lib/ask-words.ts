import { answerToolValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const askSchema = z.object({
  ...group(["title", "line", "loadFailed"]).shape,
  form: z.object({
    ...group(["name", "label", "placeholder", "help", "counter"]).shape,
    ...group(["ctrl", "cmd", "enter", "toAsk", "ask", "wait"]).shape,
    ...group(["empty", "tooLong", "rateLimited", "pausedLead", "pausedBody"])
      .shape,
  }),
  chip: group(["label", "remove", "loading", "failed"]),
  empty: group(["title", "line"]),
  how: z.object({
    ...group(["title", "figures", "figuresLine", "sentences"]).shape,
    ...group(["sentencesLine", "numbers", "numbersLine", "missing"]).shape,
    ...group(["missingLine", "answers", "answersLine"]).shape,
  }),
  answer: z.object({
    ...group(["asked", "issue", "answering", "lookingUp", "howSure"]).shape,
    ...group(["confidence", "confidenceName", "writtenBy", "numberCheck"])
      .shape,
    ...group(["numberCheckLine", "dataUsed", "notChecked", "cited"]).shape,
    ...group(["citedIssue", "figureName", "figureOn", "notEnough", "held"])
      .shape,
    ...group(["heldLead", "heldNumberCheck", "heldModel", "staleLead"]).shape,
    ...group(["staleBody", "partialLead", "partialBody", "partialFiles"]).shape,
    ...group(["failedTitle", "retry"]).shape,
  }),
  note: z.object({
    ...group(["add", "menu", "target", "noCandidate", "heldBack", "added"])
      .shape,
    ...group(["addedLine", "openIssue", "failed", "retry", "conflict"]).shape,
    ...group(["tryAgain"]).shape,
  }),
  announce: group(["ready", "held", "notEnough"]),
  steps: z.object({
    ...group(["title", "understood", "writing", "checking", "rows"]).shape,
    ...group(["matched", "done", "current", "to_do"]).shape,
    tools: group(answerToolValues),
  }),
  figures: group(["title", "row", "rows", "load", "period", "open"]),
  earlier: group([
    "title",
    "answered",
    "running",
    "not_enough_data",
    "facts_only",
    "failed",
  ]),
});

export type AskWords = z.infer<typeof askSchema>;

export function askWords(raw: unknown): AskWords {
  return z.object({ questions: askSchema }).parse(raw).questions;
}
// The words of D11 (D11 §8) from messages/en/ask/questions.json, checked by Zod.
