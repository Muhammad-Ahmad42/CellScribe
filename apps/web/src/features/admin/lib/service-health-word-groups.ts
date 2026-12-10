import * as z from "@/lib/zod";

export const word = z.string().check(z.minLength(1));

export function strings<const K extends string>(keys: readonly K[]) {
  return z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );
}

export const alertWordsSchema = strings([
  "mailboxDisconnectedLead",
  "mailboxDisconnected",
  "reportLateLead",
  "reportLate",
  "dataHealthLowLead",
  "dataHealthLow",
  "aiSpendOverLead",
  "aiSpendOver",
  "aiSpendStoppedLead",
  "aiSpendStopped",
  "jobsWaitingLeadOne",
  "jobsWaitingLeadOther",
  "jobsWaiting",
  "parseFailedLead",
  "parseFailed",
  "hoursMinutes",
  "minutes",
  "openSources",
  "openHealth",
  "openQueue",
]);
// The word-group helper of J21's words and its alert banners' group (J21 §8), kept apart so each file stays short.
