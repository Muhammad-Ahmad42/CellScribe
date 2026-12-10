import * as z from "@/lib/zod";

const word = z.string();

const resetSchema = z.object({
  title: word,
  line: word,
  email: word,
  password: word,
  confirm: word,
  save: word,
  saving: word,
  back: word,
  passwordMissing: word,
  confirmMissing: word,
  mismatch: word,
  failed: word,
  checking: word,
  unavailable: word,
  expired: z.object({ title: word, line: word, action: word }),
});

export type ResetWords = z.infer<typeof resetSchema>;

export function resetWords(auth: (key: string) => unknown): ResetWords {
  return resetSchema.parse(auth("reset"));
}
// A5's words from the auth namespace (A5 §8), read once on the server and passed to the reset card.
