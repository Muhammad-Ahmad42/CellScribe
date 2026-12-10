export interface Timers {
  setTimeout(run: () => void, delay: number): unknown;
  clearTimeout(handle: unknown): void;
}

export const systemTimers: Timers = {
  setTimeout: (run, delay) => setTimeout(run, delay),
  clearTimeout: (handle) =>
    clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export const FOLD_WINDOW_MS = 250;
export const PAUSE_AFTER_MS = 30_000;
export const REOPEN_BACKOFF_MS = [1000, 2000, 5000, 30_000] as const;
// Timers for the event stream, injectable for tests: the burst window (inferred), 30 s before "paused" (P54), the reopen backoff.
