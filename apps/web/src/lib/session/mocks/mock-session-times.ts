import { getMockControls, variantFor } from "@/lib/mock/controls";

import type { SessionTimes } from "../services/session-service";
import { IDLE_MS, LIMIT_MS, SECOND_MS } from "@/config/session";
import { now as clockNow } from "@/lib/clock";

export const AT_LIMIT_VARIANT = "atLimit";

interface MockTimes {
  expiresAt: number;
  limitAt: number;
  seen: string | null;
}

let held: MockTimes | null = null;

function toolbarEnd(): { key: string; seconds: number | null } {
  const seconds = getMockControls().sessionEndsInSeconds;
  return { key: `${seconds}|${variantFor("session") ?? ""}`, seconds };
}

function follow(times: MockTimes, now: number) {
  const { key, seconds } = toolbarEnd();
  if (key === times.seen) return;
  times.seen = key;
  if (seconds === null) return;
  times.expiresAt = now + seconds * SECOND_MS;
  if (variantFor("session") === AT_LIMIT_VARIANT)
    times.limitAt = times.expiresAt;
}

function current(now: number): MockTimes {
  held ??= {
    expiresAt: now + IDLE_MS,
    limitAt: now + LIMIT_MS,
    seen: null,
  };
  follow(held, now);
  return held;
}

export function mockSessionTimes(now = clockNow()): SessionTimes {
  const { expiresAt, limitAt } = current(now);
  return { expiresAt, limitAt };
}

export function renewMockSession(now = clockNow()): SessionTimes {
  const times = current(now);
  times.expiresAt = Math.min(now + IDLE_MS, times.limitAt);
  return { expiresAt: times.expiresAt, limitAt: times.limitAt };
}

export function resetMockSession() {
  held = null;
}
// Mock only: the session's end times for the life of the page; the toolbar's end control moves them, an active mark renews them.
