import * as z from "@/lib/zod";

const word = z.string();

const passwordSchema = z.object({
  show: word,
  hide: word,
  rules: z.object({ length: word, notEmail: word, match: word }),
  status: z.object({ unmet: word, met: word, failed: word }),
  allMet: word,
  tooCommon: word,
  tooLong: word,
  rulesUnmet: word,
});

export type PasswordWords = z.infer<typeof passwordSchema>;

export function passwordWords(auth: (key: string) => unknown): PasswordWords {
  return passwordSchema.parse(auth("password"));
}
// The words the password fields share (A2 §8, A5 §8): show and hide, the three rules, their hidden status words and the save messages.
