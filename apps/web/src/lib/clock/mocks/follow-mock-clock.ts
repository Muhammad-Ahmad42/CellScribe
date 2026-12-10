import { getMockControls, subscribeMockControls } from "@/lib/mock/controls";

import { startClockAt } from "../clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";

export function instantOf(choice: string | null): number | null {
  if (choice === null) return null;
  const named = Object.entries(clockFixtures).find(([name]) => name === choice);
  const instant = Date.parse(named ? named[1] : choice);
  return Number.isNaN(instant) ? null : instant;
}

export function followMockClock(): () => void {
  let chosen = getMockControls().clock;
  startClockAt(instantOf(chosen));
  return subscribeMockControls(({ clock }) => {
    if (clock === chosen) return;
    chosen = clock;
    startClockAt(instantOf(clock));
  });
}
// Mock only: starts the clock at the toolbar's choice, a clock fixture's name or an instant, and follows later choices.
