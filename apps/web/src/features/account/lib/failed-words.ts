import * as z from "@/lib/zod";

const word = z.string();
const reason = z.object({ title: word, line: word, action: word });

const failedSchema = z.object({
  disabled: reason,
  locked: reason,
  company: reason,
  unknown: reason,
  reference: word,
  referenceHelp: word,
});

export type FailedWords = z.infer<typeof failedSchema>;

export function failedWords(auth: (key: string) => unknown): FailedWords {
  return failedSchema.parse(auth("failed"));
}
// A7's words from the auth namespace (A7 §8), read once on the server and passed to the failure card.
