import * as z from "@/lib/zod";

const word = z.string();

const expiredSchema = z.object({
  title: word,
  idle: word,
  limit: word,
  lost: word,
  pageLabel: word,
  action: word,
  help: word,
  draft: word,
  errorTitle: word,
  errorLine: word,
});

export type ExpiredWords = z.infer<typeof expiredSchema>;

export function expiredWords(auth: (key: string) => unknown): ExpiredWords {
  return expiredSchema.parse(auth("expired"));
}
// A6's words from the auth namespace (A6 §8), read once on the server and passed to the session-expired card.
