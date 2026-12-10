import { describe, expect, it } from "vitest";

import { nextTickDelay, readSessionClock, sessionEnd } from "./session-clock";

const NOW = Date.parse("2026-11-17T05:40:00Z");
const seconds = (count: number) => NOW + count * 1000;

describe("the session clock (06 §5, O14)", () => {
  it("ends at the idle time when it comes before the limit", () => {
    expect(
      sessionEnd({ expiresAt: seconds(60), limitAt: seconds(600) }),
    ).toEqual({ at: seconds(60), by: "idle" });
  });

  it("ends at the limit when it comes first or at the same moment", () => {
    expect(
      sessionEnd({ expiresAt: seconds(60), limitAt: seconds(60) }),
    ).toEqual({ at: seconds(60), by: "limit" });
    expect(sessionEnd({ expiresAt: null, limitAt: seconds(5) })?.by).toBe(
      "limit",
    );
  });

  it("knows no end without times", () => {
    const times = { expiresAt: null, limitAt: null };
    expect(readSessionClock(times, NOW)).toEqual({
      secondsLeft: null,
      form: "none",
      endsBy: null,
    });
    expect(nextTickDelay(times, NOW)).toBeNull();
  });

  it("shows no warning until two minutes are left", () => {
    const times = { expiresAt: seconds(121), limitAt: seconds(9000) };
    expect(readSessionClock(times, NOW).form).toBe("none");
    expect(readSessionClock(times, seconds(1)).form).toBe("warning");
    expect(readSessionClock(times, seconds(1)).secondsLeft).toBe(120);
  });

  it("takes the limit form when the limit ends the session inside the warning", () => {
    const times = { expiresAt: seconds(1800), limitAt: seconds(90) };
    expect(readSessionClock(times, NOW)).toEqual({
      secondsLeft: 90,
      form: "limit",
      endsBy: "limit",
    });
  });

  it("rounds a part second up and never goes below zero", () => {
    const times = { expiresAt: NOW + 500, limitAt: null };
    expect(readSessionClock(times, NOW).secondsLeft).toBe(1);
    expect(readSessionClock(times, seconds(5)).secondsLeft).toBe(0);
  });

  it("sleeps until the warning, then wakes each second", () => {
    const times = { expiresAt: seconds(1800), limitAt: null };
    expect(nextTickDelay(times, NOW)).toBe((1800 - 120) * 1000);
    expect(nextTickDelay(times, seconds(1700))).toBe(1000);
    expect(nextTickDelay(times, seconds(1700) + 250)).toBe(750);
    expect(nextTickDelay(times, seconds(1800))).toBe(0);
  });
});
// Unit tests of the session clock: which end comes first, the seconds left, the warning and limit forms, and the next tick.
