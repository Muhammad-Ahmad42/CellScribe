export const RESEND_SECONDS = 60;

const SECOND_MS = 1000;

export const resendReadyAt = (sentAt: number) =>
  sentAt + RESEND_SECONDS * SECOND_MS;

export const waitUntilAfter = (now: number, seconds: number) =>
  now + seconds * SECOND_MS;

export function secondsLeft(readyAt: number, now: number): number {
  return Math.max(0, Math.ceil((readyAt - now) / SECOND_MS));
}

export function minutesAndSeconds(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}
// A3's timing (A3 §6, P45): a resend is ready 60 seconds after the last send, or after a 429's Retry-After; shown as m:ss.
