const STEPS_S = [30, 120, 600, 1800, 3600] as const;
const JITTER = 0.2;
const HOURLY_S = 3600;

export function backoffSeconds(attempts: number, random: number): number {
  const base = STEPS_S[Math.max(0, attempts - 1)] ?? HOURLY_S;
  const spread = 1 + (random * 2 - 1) * JITTER;
  return Math.round(base * spread);
}

export function nextTryAt(attempts: number, now: Date, random: number): string {
  return new Date(
    now.getTime() + backoffSeconds(attempts, random) * 1000,
  ).toISOString();
}

export function isDue(nextTry: string | null, now: Date): boolean {
  return nextTry === null || Date.parse(nextTry) <= now.getTime();
}
// The upload backoff of ADR 0010 (FA-12): 30 s, 2 min, 10 min, 30 min, then hourly, each with 20 % jitter.
