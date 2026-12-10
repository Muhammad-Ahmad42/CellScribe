let offset = 0;

export function now(): number {
  return Date.now() + offset;
}

export function startClockAt(instant: number | null): void {
  offset = instant === null ? 0 : instant - Date.now();
}
// The one clock app code reads (11 §2.3): the system time, or a chosen start instant that runs on from the moment it is set.
