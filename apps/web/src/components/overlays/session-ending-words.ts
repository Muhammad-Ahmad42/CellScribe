import type { SessionClockReading } from "@/lib/session";
import * as z from "@/lib/zod";

const word = z.string();

const wordsSchema = z.object({
  title: word,
  idleLine: word,
  limitLine: word,
  signOut: word,
  stay: word,
  keepWorking: word,
  renewing: word,
  renewed: word,
  oneMinute: word,
  thirtySeconds: word,
  failed: z.object({ timeout: word, network: word, server: word }),
  signOutFailed: word,
});

export type SessionEndingWords = z.infer<typeof wordsSchema> & {
  retry: string;
};

export function sessionEndingWords(
  shell: (key: string) => unknown,
  states: (key: string) => unknown,
): SessionEndingWords {
  return {
    ...wordsSchema.parse(shell("sessionEnding")),
    retry: word.parse(states("retry")),
  };
}

export function timeLeft(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export function countdownStatus(
  { secondsLeft }: SessionClockReading,
  words: SessionEndingWords,
): string {
  if (secondsLeft === null || secondsLeft > 60) return "";
  return secondsLeft > 30 ? words.oneMinute : words.thirtySeconds;
}
// O14's words from the shell namespace and the shared Retry, the "m:ss" count, and the two spoken marks at 1:00 and 0:30.
