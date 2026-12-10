import type { SessionTimes } from "./services/session-service";
import { SECOND_MS, WARNING_SECONDS } from "@/config/session";
import { now as clockNow } from "@/lib/clock";

export type SessionEndReason = "idle" | "limit" | "lost" | "signed_out";
export type SessionClockForm = "none" | "warning" | "limit";

export interface SessionClockReading {
  secondsLeft: number | null;
  form: SessionClockForm;
  endsBy: "idle" | "limit" | null;
}

export interface SessionClock {
  now(): number;
  setTimeout(run: () => void, delay: number): unknown;
  clearTimeout(handle: unknown): void;
}

export const systemClock: SessionClock = {
  now: () => clockNow(),
  setTimeout: (run, delay) => setTimeout(run, delay),
  clearTimeout: (handle) =>
    clearTimeout(handle as ReturnType<typeof setTimeout>),
};

interface SessionEnd {
  at: number;
  by: "idle" | "limit";
}

export function sessionEnd({
  expiresAt,
  limitAt,
}: SessionTimes): SessionEnd | null {
  if (limitAt !== null && (expiresAt === null || limitAt <= expiresAt)) {
    return { at: limitAt, by: "limit" };
  }
  return expiresAt === null ? null : { at: expiresAt, by: "idle" };
}

export function readSessionClock(
  times: SessionTimes,
  now: number,
): SessionClockReading {
  const end = sessionEnd(times);
  if (!end) return { secondsLeft: null, form: "none", endsBy: null };
  const secondsLeft = Math.max(0, Math.ceil((end.at - now) / SECOND_MS));
  const warning = secondsLeft <= WARNING_SECONDS;
  const form = !warning ? "none" : end.by === "limit" ? "limit" : "warning";
  return { secondsLeft, form, endsBy: end.by };
}

export function nextTickDelay(times: SessionTimes, now: number): number | null {
  const end = sessionEnd(times);
  if (!end) return null;
  const left = end.at - now;
  if (left <= 0) return 0;
  const untilWarning = left - WARNING_SECONDS * SECOND_MS;
  if (untilWarning > 0) return untilWarning;
  return left % SECOND_MS || SECOND_MS;
}
// The session clock (06 §5, O14): which end comes first, the seconds left, the warning or limit form, and when to look again.
