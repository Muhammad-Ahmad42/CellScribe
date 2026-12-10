const DAY_MS = 86_400_000;

export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

export const round1 = (value: number) => Math.round(value * 10) / 10;

export function dayBefore(day: string, count: number): string {
  const time = Date.parse(`${day}T00:00:00Z`) - count * DAY_MS;
  return new Date(time).toISOString().slice(0, 10);
}

export function daysTo(last: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) =>
    dayBefore(last, count - 1 - index),
  );
}
// Mock only: D5's fixed-seed numbers (the repository has no faker) and the day arithmetic its fixtures share.
