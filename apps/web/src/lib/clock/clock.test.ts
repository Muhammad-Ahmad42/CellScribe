import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { startClockAt } from "./clock";
import { now } from "./index";
import {
  CLOCK_FIXTURE_NAMES,
  clockFixtures,
  followMockClock,
  instantOf,
} from "./mocks";

const SYSTEM = Date.parse("2026-11-21T09:00:00Z");
const MINUTE = 60_000;

const inRiyadh = (instant: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(instant));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(SYSTEM);
});

afterEach(() => {
  startClockAt(null);
  setMockControls(DEFAULT_CONTROLS);
  vi.useRealTimers();
});

describe("the clock (11 §2.3)", () => {
  it("reads the system time when no start is chosen", () => {
    expect(now()).toBe(SYSTEM);
    vi.advanceTimersByTime(MINUTE);
    expect(now()).toBe(SYSTEM + MINUTE);
  });

  it("starts at a chosen instant and runs on from there", () => {
    const start = Date.parse(clockFixtures.referenceMorning);
    startClockAt(start);
    expect(now()).toBe(start);
    vi.advanceTimersByTime(5 * MINUTE);
    expect(now()).toBe(start + 5 * MINUTE);
  });

  it("goes back to the system time when the start is cleared", () => {
    startClockAt(Date.parse(clockFixtures.afternoon));
    startClockAt(null);
    expect(now()).toBe(SYSTEM);
  });
});

describe("the clock fixtures", () => {
  it("hold the three named times of the test plan in the workspace zone", () => {
    expect(CLOCK_FIXTURE_NAMES).toEqual([
      "referenceMorning",
      "afternoon",
      "afterWindow",
    ]);
    expect(inRiyadh(clockFixtures.referenceMorning)).toBe("18 Nov 2026, 08:40");
    expect(inRiyadh(clockFixtures.afternoon)).toBe("18 Nov 2026, 15:00");
    expect(inRiyadh(clockFixtures.afterWindow)).toBe("21 Nov 2026, 08:40");
  });

  it("turn a fixture name or an instant into a time, and anything else into none", () => {
    expect(instantOf("afterWindow")).toBe(
      Date.parse(clockFixtures.afterWindow),
    );
    expect(instantOf("2026-11-19T00:00:00Z")).toBe(
      Date.parse("2026-11-19T00:00:00Z"),
    );
    expect(instantOf("teatime")).toBeNull();
    expect(instantOf(null)).toBeNull();
  });
});

describe("following the toolbar's clock in a mock build", () => {
  it("starts at the toolbar's choice and follows a later one", () => {
    setMockControls({ clock: "referenceMorning" });
    const stop = followMockClock();
    expect(now()).toBe(Date.parse(clockFixtures.referenceMorning));
    setMockControls({ clock: "afternoon" });
    expect(now()).toBe(Date.parse(clockFixtures.afternoon));
    setMockControls({ clock: null });
    expect(now()).toBe(SYSTEM);
    stop();
  });

  it("is the system time with no choice", () => {
    const stop = followMockClock();
    expect(now()).toBe(SYSTEM);
    stop();
  });
});
// Tests the clock with fake timers: the system time, a chosen start that runs on, the fixtures and the toolbar's choice.
