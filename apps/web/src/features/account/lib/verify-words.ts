import * as z from "@/lib/zod";

const word = z.string();
const result = z.object({ title: word, line: word, action: word });

const verifySchema = z.object({
  title: word,
  line: word,
  note: word,
  resendIn: word,
  resend: word,
  sending: word,
  canResend: word,
  sent: word,
  resendFailed: word,
  back: word,
  checking: word,
  unavailable: word,
  retry: word,
  cause: z.object({ timeout: word, network: word, server: word }),
  confirmed: result,
  cannotUse: result,
});

export type VerifyWords = z.infer<typeof verifySchema>;

export function verifyWords(auth: (key: string) => unknown): VerifyWords {
  return verifySchema.parse(auth("verify"));
}
// A3's words from the auth namespace (A3 §8), read once on the server and passed to the verify card.
