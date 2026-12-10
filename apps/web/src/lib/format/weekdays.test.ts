import { describe, expect, it } from "vitest";

import { formatShortWeekday, weekdayName } from "./weekdays";

describe("weekdays", () => {
  it("names each weekday from its number, Monday first", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(weekdayName)).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);
  });

  it("cuts an instant's weekday in the zone", () => {
    const late = "2026-11-18T22:30:00Z";
    expect(formatShortWeekday(late, "UTC")).toBe("Wed");
    expect(formatShortWeekday(late, "Asia/Riyadh")).toBe("Thu");
  });
});
// Unit tests of the weekday names and of an instant's short weekday in a zone.
