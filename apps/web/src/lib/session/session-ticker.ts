import {
  nextTickDelay,
  readSessionClock,
  type SessionClock,
} from "./session-clock";
import type { SessionState, SessionStore } from "./session-types";

const changed = (state: SessionState, previous: SessionState) =>
  state.now !== previous.now ||
  state.status !== previous.status ||
  state.expiresAt !== previous.expiresAt ||
  state.limitAt !== previous.limitAt;

export function startSessionTicker(
  store: SessionStore,
  clock: SessionClock,
): () => void {
  let handle: unknown = null;
  const clear = () => {
    if (handle !== null) clock.clearTimeout(handle);
    handle = null;
  };
  const check = () => {
    clear();
    const state = store.getState();
    if (state.status !== "ready") return;
    const now = clock.now();
    const { secondsLeft, endsBy } = readSessionClock(state, now);
    if (secondsLeft === 0 && endsBy) return state.expire(endsBy);
    const delay = nextTickDelay(state, now);
    if (delay === null) return;
    handle = clock.setTimeout(() => {
      handle = null;
      store.getState().tick();
    }, delay);
  };
  const unsubscribe = store.subscribe((state, previous) => {
    if (changed(state, previous)) check();
  });
  check();
  return () => {
    clear();
    unsubscribe();
  };
}
// Drives the session clock: sleeps until the warning, then ticks each second, and ends the session at its first end time.
