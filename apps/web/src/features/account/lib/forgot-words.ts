import * as z from "@/lib/zod";

const word = z.string();

const forgotSchema = z.object({
  title: word,
  line: word,
  email: word,
  emailPlaceholder: word,
  emailMissing: word,
  emailMalformed: word,
  send: word,
  sending: word,
  back: word,
  failed: word,
  sent: z.object({ title: word, line: word, note: word }),
});

export type ForgotWords = z.infer<typeof forgotSchema>;

export function forgotWords(auth: (key: string) => unknown): ForgotWords {
  return forgotSchema.parse(auth("forgot"));
}
// A4's words from the auth namespace (A4 §8), read once on the server and passed to the forgot-password card.
